// Launch corridor math: cos(i) = cos(lat) * sin(az).

export function launchAzimuths(latDeg, incDeg) {
  const lat = (latDeg * Math.PI) / 180;
  const inc = (incDeg * Math.PI) / 180;
  const ratio = Math.cos(inc) / Math.cos(lat);
  if (ratio < -1 || ratio > 1) {
    throw new Error("inclination not reachable from this latitude");
  }
  const base = (Math.asin(ratio) * 180) / Math.PI;
  const a = ((base % 360) + 360) % 360;
  const b = ((180 - base) % 360 + 360) % 360;
  return [a, b];
}

export function launchAzimuth(latDeg, incDeg) {
  const [a, b] = launchAzimuths(latDeg, incDeg);
  return a <= 180 ? a : b;
}

export function inclinationFromAzimuth(latDeg, azDeg) {
  const lat = (latDeg * Math.PI) / 180;
  const az = (azDeg * Math.PI) / 180;
  let ratio = Math.cos(lat) * Math.sin(az);
  ratio = Math.max(-1, Math.min(1, ratio));
  return (Math.acos(ratio) * 180) / Math.PI;
}

export function inCorridor(azDeg, minAzDeg, maxAzDeg) {
  return azDeg >= minAzDeg && azDeg <= maxAzDeg;
}
