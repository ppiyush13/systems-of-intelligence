"""Local RK4 flight twin built from spacerace-docs/PHYSICS_SPEC.md section 4.
Read-only tool: no network, no game API. Runs Python-subset VM programs by exec()
with only the builtins the VM spec lists.
"""
import math, sys

G0 = 9.80665
BODIES = {
    "earth": dict(mu=3.986004418e14, R=6371000.0, g0=9.80665, temp0=288.0, rho0=1.225, H=8400.0,
                  atm_top=110000.0, kSG=1.7415e-4, gammaR=401.8, p0=101325.0, jet=(11500.0, 4200.0, 26.0)),
    "moon": dict(mu=4.9048695e12, R=1737400.0, g0=1.625, temp0=210.0, rho0=0.0, H=1.0,
                 atm_top=0.0, kSG=0.0, gammaR=0.0, p0=0.0, jet=(0, 1, 0), rot=4.62),
}
PROP_ISP = {"kerolox": 342.0, "methalox": 378.0, "hydrolox": 455.0}


def clamp(x, lo, hi):
    return lo if x < lo else (hi if x > hi else x)


def load_program(path):
    src = open(path).read()
    env = {"__builtins__": {}, "math": math}
    for n in ("sqrt sin cos tan asin acos atan atan2 hypot exp log log10 pow floor ceil radians degrees fabs isnan isinf").split():
        env[n] = getattr(math, n)
    env.update(abs=abs, round=round, min=min, max=max, sum=sum, len=len, int=int, float=float, bool=bool,
               range=range, clamp=clamp, __import__=lambda *a, **k: math)
    exec(compile(src, path, "exec"), env)
    return env["step"]


class Stage:
    def __init__(self, prop, prop_t, n, f_kn, eps, dry_t, fuel_t=None):
        self.n = n
        self.f_vac = f_kn * 1000.0
        self.eps = eps
        self.dry = dry_t * 1000.0
        self.prop_cap_t = prop_t
        self.fuel = (prop_t if fuel_t is None else fuel_t) * 1000.0
        eps_norm = clamp(math.log(eps / 8.0) / math.log(15.0), 0.0, 1.0)
        self.isp_vac = PROP_ISP[prop] * (0.91 + 0.13 * eps_norm)


class Sim:
    def __init__(self, body, phase, stages, payload_t=0.0, extra_t=0.0, fairing=None, elevation=0.0,
                 v_rot=None, wind_shear=0.0, atm_disp=1.0, thrust_disp=1.0, wind_disp=0.0,
                 telem_thrust_vac=False, telem_extra=True, booster_area_fuel_based=False, target_alt=220000.0):
        self.b = BODIES[body]; self.body = body; self.phase = phase
        self.stages = stages; self.si = 0
        self.payload = payload_t * 1000.0; self.extra = extra_t * 1000.0
        self.fairing = fairing; self.fairing_on = fairing is not None
        self.elev = elevation
        self.v_rot = self.b.get("rot", 0.0) if v_rot is None else v_rot
        self.wind = wind_shear; self.atm_disp = atm_disp; self.thrust_disp = thrust_disp; self.wind_disp = wind_disp
        self.telem_thrust_vac = telem_thrust_vac; self.telem_extra = telem_extra
        self.area_fuel_based = booster_area_fuel_based
        self.target_alt = target_alt
        R = self.b["R"]
        self.r = R; self.th = 0.0; self.vr = 0.0; self.vt = self.v_rot
        self.t = 0.0; self.mem = {}
        self.cmd = dict(throttle=0.0, pitch=90.0, eng=1)
        self.peak_q = 0.0; self.peak_g = 0.0; self.peak_heat = 0.0; self.g_load = 0.0
        self.log = []; self.events = []

    # ---- environment
    def atm(self, alt):
        b = self.b
        h = max(0.0, alt) + max(0.0, self.elev)
        if b["atm_top"] <= 0 or h >= b["atm_top"]:
            return 0.0, 0.0, 300.0 if b["atm_top"] <= 0 else max(180.0, math.sqrt(b["gammaR"] * 190.0)), h
        He = (1.04 if h < 12000.0 else 0.90) * b["H"]
        tau = clamp((b["atm_top"] - h) / 6000.0, 0.0, 1.0)
        e = math.exp(-h / He) * tau * self.atm_disp
        T = max(190.0, b["temp0"] - 0.0055 * min(h, 12000.0))
        return b["rho0"] * e, b["p0"] * e, max(180.0, math.sqrt(b["gammaR"] * T)), h

    def v_wind(self, h):
        if self.phase != "ascent" or self.b["atm_top"] <= 0:
            return 0.0
        pk, w, amp = self.b["jet"]; z = (h - pk) / w
        if self.wind != 0.0:
            sign = -1.0 if self.wind_disp < -0.15 else 1.0
            fade = clamp((self.b["atm_top"] - h) / 35000.0, 0.0, 1.0)
            return sign * self.wind * (0.32 + 0.68 * math.exp(-0.5 * z * z)) * fade * (1.0 + 0.10 * self.wind_disp)
        return self.wind_disp * amp * math.exp(-0.5 * z * z)

    def mass(self, fuel=None):
        st = self.stages[self.si]
        m = self.payload + self.extra + (self.fairing["mass_t"] * 1000.0 if self.fairing_on else 0.0)
        for i in range(self.si, len(self.stages)):
            m += self.stages[i].dry + (self.stages[i].fuel if (i != self.si or fuel is None) else fuel)
        return m

    def thrust_state(self, alt):
        st = self.stages[self.si]
        _, p, _, _ = self.atm(alt)
        loss = clamp((p / 101325.0) * (0.045 + 0.0072 * st.eps), 0.0, 0.72)
        eta = max(0.20, 1.0 - loss)
        return st.n * st.f_vac * eta * self.thrust_disp, st.isp_vac * eta

    def aero(self, r, vr, vt, pitch_rad):
        R = self.b["R"]; alt = r - R
        rho, p, a_s, h = self.atm(alt)
        vat = vt - self.v_rot * (r / R) - self.v_wind(h)
        va = math.hypot(vr, vat)
        q = 0.5 * rho * va * va
        mach = va / a_s
        if self.phase == "ascent":
            if self.fairing is not None:
                Dm = self.fairing["diameter_m"]; A = math.pi * (max(1.0, Dm) / 2) ** 2
                f = clamp(self.fairing["length_m"] / Dm, 1.5, 12.0)
            else:
                A = 16.0; f = 2.8
            cd = clamp(0.34 / math.sqrt(f), 0.14, 0.34) + 0.28 * math.exp(-((mach - 1.05) / 0.32) ** 2)
            if mach > 1.25:
                cd += 0.13 / math.sqrt(max(0.3, mach * mach - 0.85))
            cd *= 1.0 if self.fairing_on else 2.75
        elif self.phase == "booster_landing":
            st = self.stages[self.si]
            mp = st.fuel / 1000.0 if self.area_fuel_based else st.prop_cap_t
            A = clamp(6.5 + 0.045 * mp, 7.0, 28.0); cd = 1.15
        else:
            A = 0.0; cd = 0.0
        D = q * cd * A
        if va > 1e-9:
            Dr = -D * vr / va; Dt = -D * vat / va
        else:
            Dr = Dt = 0.0
        return q, mach, va, vat, Dr, Dt, rho

    def deriv(self, s, cmd):
        r, th, vr, vt, fuel = s
        b = self.b; R = b["R"]
        m = self.mass(fuel)
        pr = math.radians(cmd["pitch"])
        F = 0.0; mdot = 0.0
        st = self.stages[self.si]
        if cmd["throttle"] > 0.0 and fuel > 0.0:
            Fmax, isp = self.thrust_state(r - R)
            F = Fmax * clamp(cmd["throttle"], 0.32, 1.0) * (cmd["eng"] / st.n)
            mdot = F / (isp * G0)
        q, mach, va, vat, Dr, Dt, rho = self.aero(r, vr, vt, pr)
        ar = (F * math.sin(pr) + Dr) / m - b["mu"] / (r * r) + vt * vt / r
        at = (F * math.cos(pr) + Dt) / m - vr * vt / r
        nong = math.hypot(F * math.sin(pr) + Dr, F * math.cos(pr) + Dt) / m / G0
        return (vr, vt / r - self.v_rot / R, ar, at, -mdot), (F, nong, q, m)

    def rk4(self, dt=0.5):
        st = self.stages[self.si]
        s = (self.r, self.th, self.vr, self.vt, st.fuel)
        c = self.cmd
        k1, aux = self.deriv(s, c)
        k2, _ = self.deriv(tuple(s[i] + 0.5 * dt * k1[i] for i in range(5)), c)
        k3, _ = self.deriv(tuple(s[i] + 0.5 * dt * k2[i] for i in range(5)), c)
        k4, _ = self.deriv(tuple(s[i] + dt * k3[i] for i in range(5)), c)
        n = tuple(s[i] + dt / 6.0 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(5))
        self.r, self.th, self.vr, self.vt = n[0], n[1], n[2], n[3]
        st.fuel = max(0.0, n[4])
        self.t += dt
        F, nong, q, m = aux
        self.g_load = nong
        self.peak_g = max(self.peak_g, nong); self.peak_q = max(self.peak_q, q)
        return F

    def telem(self):
        b = self.b; R = b["R"]; st = self.stages[self.si]
        alt = self.r - R
        q, mach, va, vat, Dr, Dt, rho = self.aero(self.r, self.vr, self.vt, math.radians(self.cmd["pitch"]))
        Fmax, isp = self.thrust_state(alt)
        if self.telem_thrust_vac:
            Fmax = st.n * st.f_vac
        vrel = self.vt - self.v_rot * (self.r / R)
        vs = math.hypot(self.vr, vrel)
        m = self.mass()
        g = b["mu"] / (self.r * self.r)
        heat = b["kSG"] * math.sqrt(rho / (2.0 if self.phase == "booster_landing" else 1.5)) * va ** 3
        t = dict(phase=self.phase, body_id=self.body, t=self.t, alt_m=alt, r_m=self.r, body_radius_m=R,
                 body_g_ms2=b["g0"], gravity_ms2=b["g0"], local_g_ms2=g, rot_vel_ms=self.v_rot,
                 escape_vel_ms=math.sqrt(2 * b["mu"] / R), target_alt_m=self.target_alt,
                 downrange_m=self.th * R, pad_error_m=abs(self.th * R), v_radial_ms=self.vr,
                 v_tangential_ms=self.vt, v_rel_tangential_ms=vrel, v_surface_ms=vs, v_air_ms=va,
                 wind_shear_ms=self.wind, orbital_speed_ms=math.hypot(self.vr, self.vt),
                 speed_ms=math.hypot(self.vr, self.vt) if self.phase == "ascent" else vs,
                 mach=mach, dyn_pressure_pa=q, max_q_limit_pa=(self.fairing or {}).get("max_q_pa", 52000.0) if self.phase == "ascent" else 72000.0,
                 aoa_deg=0.0, atm_pressure_pa=self.atm(alt)[1], heat_flux_wm2=heat, convective_heat_wm2=heat,
                 radiative_heat_wm2=0.0, ablator_remaining_t=0.0, g_load=self.g_load, mass_t=m / 1000.0,
                 stage_idx=self.si, stage_fuel_t=st.fuel / 1000.0, engine_count=float(st.n),
                 single_engine_thrust_kn=Fmax / st.n / 1000.0, min_throttle=0.32, max_thrust_kn=Fmax / 1000.0,
                 isp_eff_s=isp, nozzle_eps=st.eps, fairing_attached=self.fairing_on,
                 max_touchdown_speed_ms=3.5 if self.phase == "booster_landing" else 7.5,
                 chutes_deployed=False, chute_max_mass_t=0.0, terrain_slope_deg=0.0, boulder_hazard=0.0,
                 anchor_required_above_ms=0.0, anchor_grapple_armed=False)
        return t

    def apply(self, out):
        st = self.stages[self.si]
        thr = float(out.get("throttle", 0.0) or 0.0)
        if thr != 0.0 and (thr < 0.32 - 1e-12 or thr > 1.0 + 1e-12):
            self.events.append("T+%.1f WARN throttle out of range %.4f" % (self.t, thr))
        p = float(out.get("pitch_deg", 90.0))
        lim = 90.0 if self.phase == "ascent" else 180.0
        if abs(p) > lim + 1e-9:
            self.events.append("T+%.1f WARN pitch out of range %.2f" % (self.t, p)); p = clamp(p, -lim, lim)
        e = out.get("active_engines", st.n)
        if e != int(e) or e < 1 or e > st.n:
            self.events.append("T+%.1f WARN active_engines %r" % (self.t, e)); e = clamp(int(e), 1, st.n)
        self.cmd = dict(throttle=thr, pitch=p, eng=int(e))
        return out
