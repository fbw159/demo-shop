"""Ersatz für Pillow im Browser: Bilder macht hier niemand, proj.build() läuft ohne sie weiter."""


class _Fehlt:
    def __init__(self, name):
        self._name = name

    def __getattr__(self, _):
        raise ImportError(f"{self._name} gibt es im Browser nicht")


Image, ImageDraw, ImageFont, ImageColor, ImageFilter, ImageOps, ImageChops = (_Fehlt(n) for n in ("Image", "ImageDraw", "ImageFont", "ImageColor", "ImageFilter", "ImageOps", "ImageChops"))
