# Class Detail Document

Daniel Downes · Adrian Ashley · Jonathan Haynes · Javid Mahdavi

## Class Name: ddDragon

### General Description

Represents a dragon, and manages movement based on the state it is in.

### Attributes

| Name | Type | Detail |
| --- | --- | --- |
| `Spawn` | function | Initialises a dragon with a given path-of-curves file. |
| `Update` | function | Moves the dragon one step along the path. |
| `CheckIfDie` | function | Returns TRUE if the passed bounding box is in collision with the dragons bounding box. |
| `m_speed` | float | The step amount that the dragon moves along the path per call to ‘Update’. |
| `vPos` | D3DXVECTOR3 | The current position of the dragon. |
| `m_iHealth` | integer | The state of the dragon: -1 = Dead, 0 = Falling from sky, >0 = Alive. |
| `thePath` | ddCrvPath | The linked list of 3D Bezier curves that define the path of the dragon. |
| `m_Bound` | ddPysBoundBox3 | The bounding box of the dragon. |
| `m_time` | float | Current time that the dragon is working from. |
| `m_iCurCurve` | integer | The current curve in the linked list that the dragon is flying along. |
| `m_Vel` | ddPysVelocity3 | Once the dragon is falling from the sky, this attribute is used to store/control the velocity and gravity of the fall. |
| `m_FallRotMat` | D3DXMATRIX | Once in a fall state, this matrix is applied and holds the rotations of the dragon (the last rotations applied when in the alive state). |
| `m_oldTime` | float | Needed for the control of falling. |

*Dragon Force - Class Detail*
