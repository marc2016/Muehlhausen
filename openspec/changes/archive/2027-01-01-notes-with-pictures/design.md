# Design

## Decisions

- **Tapping in the picture, not on the map.** The picture is there anyway, and the phone covers the map. The view at the moment of the picture turns a spot in it into metres. Inside a house the whole picture shows one place of the village, so only the ring moves.
- **The ring is part of the kept picture**, so it is still there wherever the picture is passed on.
- **At most 400,000 characters per picture**, 1280 pixels on the longer side at first. The web server takes 1 MB per request, and a note is saved with its picture at once, so neither can be lost alone.
- **The list holds only the address of the picture.** On the server it is a route of its own with the same check as the notes; in the preview the address holds the picture itself. So both are shown in the same way.
- **Shared pictures have the text below them**, because many apps take only the pictures. Where nothing can be shared they are saved as files.
- **A note without a picture is better than none**: if the game draws none within 3 seconds, or the device has no room for it, the words are kept alone.
