# DoReMimis Website

Song upload and download frontend for DoReMimis single-lane beatmaps: **one lane per player**.

The generator repository creates one-key tap charts and Unreal CSVs with `Lane=0`, `IsHold=False`. Simultaneous model notes are merged into one tap. Upload audio and provide BPM/offset as before; the Cloudflare request contract is unchanged. Assign each generated CSV to its player/instrument beatmap slot in Unreal.

Deploy the generator update alongside this frontend so downloaded charts match the single-lane labels. Existing cached/downloaded charts are not converted by this website; generate a fresh chart after the backend update.
