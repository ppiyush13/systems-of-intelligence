from ground.flight.rk4 import simulate, step


def test_free_fall_stays_on_ground():
    h, v = simulate(seconds=2.0, dt=0.5)
    assert h == 0.0
    assert v == 0.0


def test_thrust_lifts():
    h, v = simulate(seconds=1.0, dt=0.5, thrust_n=20_000.0, mass_kg=1000.0)
    assert h > 0.0
    assert v > 0.0


def test_single_step_matches_constant_accel():
    # With no drag, one small step should be close to h + v*dt + 0.5*a*dt^2.
    h, v = step(0.0, 0.0, 0.01, thrust_n=0.0, mass_kg=1000.0)
    assert -0.001 < h < 0.0
    assert v < 0.0
