# Class Detail Document

Daniel Downes · Adrian Ashley · Jonathan Haynes · Javid Mahdavi

## Class Name: ddTheCity

### General Description

Holds and manages the bound boxes for the city. Renders the city based on the desired scale.

### Attributes

| Name | Type | Detail |
| --- | --- | --- |
| `Init` | function | Loads the mesh and bounding boxes to a given scale. |
| `Render` | function | Renders the mesh. |
| `CheckHit` | function | Returns TRUE once when the given bounding box is in collision with any of the city’s bounding boxes. |
| `LoadBoundingBoxes` | function | Private function that loads the city’s bounding boxes. |
| `theBounds[4][53]` | ddPysBoundBox3 | Arrays of bounding boxes. The boxes are split into 4 sections/sets to make processing more efficient. One of the boxes in the array (IDed by m_iBaseBound) encompasses all the bounding boxes associated to that set. (see ‘city construction’ for details). |
| `m_iTotBounds[4]` | integer | The total number of bounding boxes for each set. |
| `m_iBaseBound[4]` | integer | The ID to the bounding box that encompasses all of its respective bounding boxes for each set. |
| `m_fScale` | float | The scale as to how the mesh and bounding boxes are transformed to. |

*Dragon Force - Class Detail*
