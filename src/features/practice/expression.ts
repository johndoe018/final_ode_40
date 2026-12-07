/** Checks rational expressions over exact integers. It does not infer domains or grade a written proof. */
type Polynomial = bigint[]
type Rational = { numerator: Polynomial; denominator: Polynomial }

const MAX_DEGREE = 16
const MAX_COEFFICIENT = 1n << 4096n

function trim(coefficients: Polynomial): Polynomial {
  while (coefficients.length > 1 && coefficients.at(-1) === 0n) coefficients.pop()
  if (coefficients.length > MAX_DEGREE + 1 || coefficients.some(value => value > MAX_COEFFICIENT || value < -MAX_COEFFICIENT)) {
    throw new Error('Expression exceeds checker limits')
  }
  return coefficients
}

function add(a: Polynomial, b: Polynomial): Polynomial {
  return trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0n) + (b[i] ?? 0n)))
}

function multiply(a: Polynomial, b: Polynomial): Polynomial {
  const product: Polynomial = Array(a.length + b.length - 1).fill(0n)
  a.forEach((coefficient, i) => b.forEach((factor, j) => { product[i + j] += coefficient * factor }))
  return trim(product)
}

function isZero(polynomial: Polynomial): boolean {
  return polynomial.length === 1 && polynomial[0] === 0n
}

function combine(a: Rational, operator: string, b: Rational): Rational {
  if (operator === '*') return { numerator: multiply(a.numerator, b.numerator), denominator: multiply(a.denominator, b.denominator) }
  if (operator === '/') {
    if (isZero(b.numerator)) throw new Error('Division by zero')
    return { numerator: multiply(a.numerator, b.denominator), denominator: multiply(a.denominator, b.numerator) }
  }
  const right = multiply(a.denominator, b.numerator)
  return {
    numerator: add(multiply(a.numerator, b.denominator), operator === '-' ? right.map(value => -value) : right),
    denominator: multiply(a.denominator, b.denominator),
  }
}

const one: Rational = { numerator: [1n], denominator: [1n] }
const minusOne: Rational = { numerator: [-1n], denominator: [1n] }
const number = /^(?:\d+(?:\.\d*)?|\.\d+)$/
const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹'

function tokens(expression: string): string[] {
  if (expression.length > 180) throw new Error('Expression exceeds checker limits')
  const normalized = expression.trim()
    .replaceAll('−', '-').replace(/[×·]/g, '*').replaceAll('÷', '/').replaceAll('**', '^')
    .replace(/([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, superscript: string) => {
      const exponent = [...superscript].map(character => {
        if (character === '⁻') return '-'
        if (character === '⁺') return '+'
        return superscripts.indexOf(character)
      }).join('')
      return `^(${exponent})`
    })
  const result = normalized.match(/\d+(?:\.\d*)?|\.\d+|[A-Za-z]+|[()+*/^\-]|\S/g) ?? []
  if (result.length > 100) throw new Error('Expression exceeds checker limits')
  return result
}

function parse(expression: string, variable: string): Rational {
  const input = tokens(expression)
  let cursor = 0
  const peek = () => input[cursor] ?? ''
  const take = () => input[cursor++] ?? ''

  function primary(): Rational {
    const token = take()
    if (token === '(') {
      const value = sum()
      if (take() !== ')') throw new Error('Missing closing parenthesis')
      return value
    }
    if (token === variable) return { numerator: [0n, 1n], denominator: [1n] }
    if (!number.test(token)) throw new Error('Unsupported expression')
    const [integer, decimal = ''] = token.split('.')
    return { numerator: [BigInt(integer + decimal)], denominator: [10n ** BigInt(decimal.length)] }
  }

  function unary(): Rational {
    if (peek() === '+') { take(); return unary() }
    if (peek() === '-') { take(); return combine(minusOne, '*', unary()) }
    const base = primary()
    if (peek() !== '^') return base
    take()
    const exponent = unary()
    if (exponent.numerator.length !== 1 || exponent.denominator.length !== 1 || exponent.numerator[0] % exponent.denominator[0] !== 0n) {
      throw new Error('Exponent must be an integer')
    }
    const power = exponent.numerator[0] / exponent.denominator[0]
    if (power < -12n || power > 12n || (power === 0n && isZero(base.numerator))) throw new Error('Unsupported exponent')
    let value = one
    for (let i = 0n; i < (power < 0n ? -power : power); i++) value = combine(value, '*', base)
    return power < 0n ? combine(one, '/', value) : value
  }

  function product(): Rational {
    let value = unary()
    while (peek() === '*' || peek() === '/' || peek() === '(' || peek() === variable) {
      const operator = peek() === '*' || peek() === '/' ? take() : '*'
      value = combine(value, operator, unary())
    }
    return value
  }

  function sum(): Rational {
    let value = product()
    while (peek() === '+' || peek() === '-') value = combine(value, take(), product())
    return value
  }

  const value = sum()
  if (cursor !== input.length) throw new Error('Unsupported expression')
  return value
}

function equal(a: Rational, b: Rational): boolean {
  const left = multiply(a.numerator, b.denominator)
  const right = multiply(b.numerator, a.denominator)
  return left.length === right.length && left.every((value, index) => value === right[index])
}

export function checkExpression(input: string, expected: string, variable = 'x'): 'equivalent' | 'different' | 'unsupported' {
  try {
    return equal(parse(input, variable), parse(expected, variable)) ? 'equivalent' : 'different'
  } catch {
    return 'unsupported'
  }
}
