/**
 * Valor em reais por extenso (ex.: 1250.5 → "mil duzentos e cinquenta reais e cinquenta centavos").
 * Trabalha em centavos inteiros: nada de aritmética com ponto flutuante sobre o valor.
 */

const UNIDADES = [
  'zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze',
  'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove',
];
const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const CENTENAS = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

/** 1 a 999 */
function ate999(n: number): string {
  if (n === 100) return 'cem';
  const c = Math.floor(n / 100);
  const r = n % 100;
  const partes: string[] = [];
  if (c) partes.push(CENTENAS[c]);
  if (r) {
    if (r < 20) partes.push(UNIDADES[r]);
    else {
      const d = Math.floor(r / 10);
      const u = r % 10;
      partes.push(u ? `${DEZENAS[d]} e ${UNIDADES[u]}` : DEZENAS[d]);
    }
  }
  return partes.join(' e ');
}

/** 0 a 999.999.999 */
function inteiro(n: number): string {
  if (n === 0) return 'zero';
  const milhoes = Math.floor(n / 1_000_000);
  const milhares = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const grupos: { texto: string; valor: number }[] = [];
  if (milhoes) grupos.push({ texto: milhoes === 1 ? 'um milhão' : `${ate999(milhoes)} milhões`, valor: milhoes });
  if (milhares) grupos.push({ texto: milhares === 1 ? 'mil' : `${ate999(milhares)} mil`, valor: milhares });
  if (resto) grupos.push({ texto: ate999(resto), valor: resto });
  // "e" entre grupos só quando o grupo seguinte é menor que 100 ou centena exata ("mil e cinquenta", "mil duzentos")
  return grupos.reduce((acc, g, i) => (i === 0 ? g.texto : `${acc}${g.valor < 100 || g.valor % 100 === 0 ? ' e ' : ' '}${g.texto}`), '');
}

export function reaisPorExtenso(valor: number): string {
  const centavosTotal = Math.round(Math.abs(valor) * 100);
  const reais = Math.floor(centavosTotal / 100);
  const centavos = centavosTotal % 100;
  const partes: string[] = [];
  if (reais > 0 || centavos === 0) {
    const de = reais > 0 && reais % 1_000_000 === 0 ? ' de' : '';
    partes.push(`${inteiro(reais)}${de} ${reais === 1 ? 'real' : 'reais'}`);
  }
  if (centavos > 0) partes.push(`${ate999(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`);
  return partes.join(' e ');
}
