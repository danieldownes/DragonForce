# Class Detail Document

Daniel Downes · Adrian Ashley · Jonathan Haynes · Javid Mahdavi

## Class Name: ddCrvPath

### General Description

Is a linked list of ddCrvPathLink objects.

### Attributes

| Name | Type | Detail |
| --- | --- | --- |
| `head` | function | Sets the pointer to the head of the list. |
| `tail` | function | Sets the pointer to the tail of the list. |
| `isTail` | function | Return TRUE if the pointer is currently pointing to the tail. |
| `isHead` | function | Return TRUE if the pointer is currently pointing to the head. |
| `next` | function | Returns the pointer to the next link in the list. |
| `prev` | function | Returns the pointer to the previous link in the list. |
| `selectNext` | function | Sets the pointer to the next link in the list. |
| `selectPrev` | function | Sets the pointer to the previous link in the list. |
| `selectN` | function | Sets the pointer to Nth link in the list. |
| `addTail` | function | Add a tail to the list. |
| `remove` | function | Removes the current link being pointed to in the list. |
| `listLength` | integer | The list length. |
| `curCurve` | ddCrvPathLink | The current pointer to the data. |

## Class Name: ddCrvPathLink

### General Description

Is the link of part of a linked list representing a path of Bezier curves.

### Attributes

| Name | Type | Detail |
| --- | --- | --- |
| `pnext` | ddCrvPathLink | A pointer to next link in the list. |
| `pprev` | ddCrvPathLink | A pointer to previous link in the list. |
| `bezier` | ddCrv4pBezier3 | The quadratic Bezier curve. |

*Dragon Force - Class Detail*
