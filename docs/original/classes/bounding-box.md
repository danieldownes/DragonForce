# Class Detail Document

Daniel Downes · Adrian Ashley · Jonathan Haynes · Javid Mahdavi

## Class Name: ddPysBoundBox3

### General Description

Represents a three dimensional bound box.

### Attributes

| Name | Type | Detail |
| --- | --- | --- |
| `IntersectBox` | function | Returns TRUE if the given bound box intersects this bound box. |
| `Translate` | function | Post-translates the box. |
| `m_Scale` | function | Post-scales the box. |
| `m_fBox[3][2]` | float | The data structure of the box, where each dimension (selected by the 1st dimension of the array), has an upper(1) and lower(0) limit selected by the 2nd dimension of the array. |

*Dragon Force - Class Detail*
