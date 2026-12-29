export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function degrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

/** Ten sam obrót, ale najwyżej o pół koła w jedną albo w drugą stronę. */
export function shorterWay(turn: number): number {
  return Math.atan2(Math.sin(turn), Math.cos(turn));
}
