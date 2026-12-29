/* Bildergalerie der Seiten Stadtkarte und Leuchtbild (die Produktseiten bringen ihre eigene mit). */
import { galerie } from './galerie-kern.js';
const { $ } = window.HS;
const e = $('[data-galerie]');
galerie(e.dataset.vergleichBilder.split(' '));
