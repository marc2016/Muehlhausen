# Design

## Stored figures

An avatar is one number for each part. New choices go to the end of their list, and each new part has the former look as number 0. So older figures stay the same, and a game that is not yet updated takes what it does not know as the usual.

## Riders

The face of a rider is put onto the 3D model pixel by pixel, because it would fall apart in a slanted model. Beard, glasses and the like go the same way: `faceOf` draws them with the code for the figure on foot, and `paint` lays that picture over the head, narrowed as the head turns. Handlebars and arms stay in front. There is one drawing of each beard, not two.

What the helmet covers is left out, as are haircuts, which still count only by their colour on wheels.

## Things over the hair

Headband, headphones and wreath leave the hair as it is; all other headgear hides what stands up from the head.
