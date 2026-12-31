# Design

The panel keeps its forms and is shown with `onPhone`, like the chat. The case of the phone has the title and the ways back and out, so the panel loses its own button to close it. `closeAccount` puts the phone away only while it shows the account.

Going to the title saves the game and loads the page again, as signing out does: the title is the first scene, and nothing of the village can stay behind. Without a connection the browser keeps the game.

The field for the admin code is offered to everyone who is no admin. The code is the secret, and the server takes no more than ten wrong ones of an account in 15 minutes.
