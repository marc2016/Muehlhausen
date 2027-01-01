# Design

## The picture travels with the mail

Many mail programs load nothing from elsewhere until the reader allows it, and a picture on the server would tell when a mail is opened. So the picture is an inline part of the mail. It costs about 180 kB for each mail. Where pictures are off, the name stands on a blue bar.

## Tables and inline styles

Mail programs, Outlook above all, know little CSS. The layout is a table, colours are also set as `bgcolor`, and every element has its styles itself. Web fonts are left out, because most programs ignore them.

## The pictures

They are cut from `website/images/dorf-<season>.webp`, with `frontend/public/title/logo.png` in twice its size on top, and are 1060 pixels wide for a mail of 530. JPEG, because Outlook shows no WebP.
