import { CubicBezierCurve3, Vector3 } from 'three'

export const districts = ['Brightwater Gate', 'Sunforge', 'Meridian', 'Glass Gardens', 'Halo Citadel']
export const districtSpacing = 1040
export const halfLength = (districtSpacing * districts.length) / 2

// Positions are relative to the centre of each district. Matching handles
// across every knot, including the join, keep both velocity and heading continuous.
type Knot = [number, number, number]
function patrol(district: number, knots: Knot[]) {
  const points = knots.map(([x, y, z]) => new Vector3(x + (district - 2) * districtSpacing, y, z))
  const tangent = points.map((_, i) =>
    points[(i + 1) % points.length]
      .clone()
      .sub(points[(i + points.length - 1) % points.length])
      .multiplyScalar(1 / 6),
  )
  return points.map((p, i) => {
    const j = (i + 1) % points.length
    return new CubicBezierCurve3(p, p.clone().add(tangent[i]), points[j].clone().sub(tangent[j]), points[j])
  })
}

export const reachPaths = [
  // Brightwater. Meet the pilot under the first gate, then turn out to
  // sea around the landing pads. The second dragon climbs over the arch.
  patrol(0, [
    [-165, 81, -24],
    [-330, 122, -59],
    [-378, 152, -222],
    [-260, 156, -342],
    [-40, 123, -371],
    [180, 135, -348],
    [335, 175, -259],
    [355, 144, -68],
    [205, 90, 21],
    [12, 67, 5],
  ]),
  patrol(0, [
    [165, 204, 336],
    [358, 177, 237],
    [392, 192, 67],
    [248, 241, 10],
    [55, 260, 12],
    [-130, 229, 28],
    [-338, 177, 102],
    [-367, 198, 278],
    [-179, 222, 368],
    [1, 183, 377],
  ]),
  // Sunforge. One long diving S past the stacks, one tight climbing
  // circuit around the opposite reactor bank.
  patrol(1, [
    [-426, 185, 207],
    [-328, 139, 30],
    [-155, 87, -35],
    [27, 55, -9],
    [227, 99, 37],
    [362, 150, 141],
    [355, 177, 289],
    [165, 152, 356],
    [-65, 132, 359],
    [-270, 165, 329],
  ]),
  patrol(1, [
    [291, 200, -310],
    [98, 161, -363],
    [-91, 144, -335],
    [-292, 177, -298],
    [-360, 214, -152],
    [-251, 262, -31],
    [-50, 290, -62],
    [134, 272, -140],
    [278, 275, -111],
    [387, 244, -193],
  ]),
  // Meridian. A figure eight with vertical separation at the crossing
  // threads the tramway twice, below and above the span.
  patrol(2, [
    [0, 89, 0],
    [199, 88, 31],
    [345, 141, 119],
    [356, 156, 311],
    [214, 181, 374],
    [100, 261, 227],
    [0, 285, 0],
    [-125, 277, -188],
    [-250, 202, -342],
    [-389, 149, -276],
    [-369, 153, -109],
    [-196, 123, -32],
  ]),
  patrol(2, [
    [-312, 179, 301],
    [-191, 146, 367],
    [-33, 177, 354],
    [12, 191, 473],
    [-153, 218, 495],
    [-333, 244, 397],
    [-419, 246, 237],
    [-344, 281, 104],
    [-210, 298, 116],
    [-184, 260, 247],
  ]),
  // Glass Gardens. A low winding valley run and a high banking circuit
  // dropping past the far side of the domes.
  patrol(3, [
    [-280, 126, -14],
    [-400, 151, -189],
    [-296, 165, -310],
    [-77, 200, -348],
    [118, 176, -365],
    [319, 138, -317],
    [425, 174, -151],
    [338, 148, 8],
    [173, 79, 40],
    [-33, 60, -22],
  ]),
  patrol(3, [
    [246, 166, 347],
    [55, 133, 392],
    [-149, 157, 351],
    [-326, 197, 316],
    [-364, 227, 149],
    [-252, 274, 65],
    [-72, 292, 133],
    [93, 264, 197],
    [248, 278, 98],
    [361, 240, 165],
  ]),
  // Halo. A low sweep through the central opening and a longer perimeter
  // dive off the island, returning through the north ring.
  patrol(4, [
    [274, 121, 5],
    [82, 78, -28],
    [-111, 65, 14],
    [-297, 126, 38],
    [-382, 185, 165],
    [-277, 186, 301],
    [-98, 145, 347],
    [134, 136, 346],
    [312, 173, 290],
    [387, 169, 128],
  ]),
  patrol(4, [
    [-368, 152, -300],
    [-210, 158, -370],
    [-4, 132, -386],
    [230, 148, -354],
    [425, 170, -284],
    [540, 126, -125],
    [556, 108, 20],
    [427, 156, -40],
    [340, 156, -168],
    [180, 156, -168],
    [0, 156, -168],
    [-160, 156, -168],
    [-306, 156, -168],
    [-420, 151, -184],
  ]),
]
