# The Bounding Box and Bezier Curve Path Developer Tool

It was identified that we would need a set of flight paths for the Dragons to follow, and a set of bounding boxes so that collision of the player and the city could be detected.

To create these curves and bounding boxes so that they would fit over the city mesh required an in-house developer tool.

Here is a screen shot of the tool with a Bezier curve path loaded:

![Dragon flight path and control points in the editor](../images/flight-path.png)

Notice that the highlighted/selected curve has four associated cross-hairs (shades of blue), these are the control points of the Bezier curve and describe how the curve should look. These can be moved by first a control, and then pressing the spacebar, this will move the selected control point to a point just in front of current view window. On moving a control point the editor will automatically update the control points in any associated curves (the curves either side of the selected curve in the linked path of curves) so to maintain the correct angle between them and the position of the end points.

In the above screen shot observe that the dragons rotate and roll so to follow the curve. Rotating the dragon to so that it always aligned to the curve was just some simple trigonometry; get the point at which the dragon is (P) at and a point just in front of first (P + δ), and work out the angle between the two for the x (horizontal) and y (vertical) fields of rotation.

Making the dragon tilt requires extra thought. Three points; P, (P + δ) and (P + 2δ) are required and then the angle that they make is to be found, this angle can then be used as a roll. The mathematical derivation of this is quoted (right).

![Handwritten derivation of the banking angle](../images/banking.png)

The bounding boxes were set up in four partitions (referred to as sets in the code and the ddTheCity Class Detail document) to aid processing speed. Within the city folder you will notice files named `*Bound.dat` (where `*` is the name of a specific bound partition). Below are screen shots of the editor with each bounding partition loaded:

![Editor view of ryanBounds.dat](../images/ryan-bounds.png)

ryanBounds.dat

![Editor view of midBounds.dat](../images/mid-bounds.png)

midBounds.dat

![Editor view of flyThoughBounds.dat](../images/fly-through-bounds.png)

flyThoughBounds.dat

![Editor view of otherBounds.dat](../images/other-bounds.png)

otherBounds.dat

Notice that for each partition there is a bounding box that covers all the bounding boxes (referred to as ‘m_iBaseBound’ in ddTheCity Class Detail document).
