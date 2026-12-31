# Design

A PNG is a zlib stream with a filter for each row. The browser's own `DecompressionStream` unpacks the stream, and undoing the filters takes few lines. It is available in every browser that the build supports. Only the kinds of PNG that the map uses are read: eight bits per channel, not interlaced.

A substitute colour for unknown kinds of land would have hidden the error, while walls, paths and heights would still have been slightly wrong.
