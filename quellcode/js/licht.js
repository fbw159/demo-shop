/* Licht und Schatten über gezeichneten Stücken: Bilder aus bilder/leer (werkzeuge/bilder.mjs, schattierung), schwarz mit Deckkraft, in mm eingepasst.
   Benutzen es: trikots.js, platten.js und auswahl.js. */
/* global LEER */
import { zahl } from './umrisse.js';

const H = window.HS;
let AVIF = true;
H.avif.then((ja) => { AVIF = ja; });
/** <image> für ein SVG in mm, Mitte des Stücks bei 0/0. */
export const licht = (n, klein) => { const L = LEER[n]; return L ? `<image href="${H.W}bilder/leer/${n}${klein || !AVIF ? '-halb' : ''}.${AVIF ? 'avif' : 'webp'}" x="${zahl(-L.px.null[0] / L.px.mm)}" y="${zahl(-L.px.null[1] / L.px.mm)}" width="${zahl(L.breite / L.px.mm)}" height="${zahl(L.hoehe / L.px.mm)}"/>` : ''; };
