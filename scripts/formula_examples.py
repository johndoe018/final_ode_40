"""Check the worked examples that accompany the formula sheet."""

from __future__ import annotations

import sympy as sp


t, x, y = sp.symbols("t x y", real=True)
exp, sin, cos, log = sp.exp, sp.sin, sp.cos, sp.log
matrix = sp.Matrix
checked = set()


def equal(card, actual, expected=0):
    residual = actual - expected
    entries = residual if isinstance(residual, sp.MatrixBase) else [residual]
    if any(sp.simplify(entry) != 0 for entry in entries):
        raise SystemExit(f"{card}: nonzero residual {residual}")
    checked.add(card)


def scalar(card, coefficients, expression, forcing=0, initial=None):
    equal(card, sum(c * sp.diff(expression, t, n) for n, c in enumerate(coefficients)), forcing)
    if initial:
        t0, values = initial
        for n, value in enumerate(values):
            equal(card, sp.diff(expression, t, n).subs(t, t0), value)


def system(card, a, solution, forcing=None, initial=None):
    if forcing is None:
        forcing = sp.zeros(a.rows, solution.cols)
    equal(card, solution.diff(t) - a * solution, forcing)
    if initial:
        t0, value = initial
        equal(card, solution.subs(t, t0), value)


def main():
    scalar("classification", [-2*t, t**2], 3*t**2, initial=(1, [3]))
    scalar("linear", [-3, 1], 2*exp(3*t) - exp(t), 2*exp(t), (0, [1]))
    separated = -1/(1+t**2)
    scalar("separable", [0, 1], separated, 2*t*separated**2, (0, [-1]))

    # The unique real pole of the normalized coefficients bounds the interval through 0.
    card = "uniqueness"
    singular = sp.singularities(-1/(t+2), t).union(sp.singularities(t**2/(t+2), t))
    if singular != sp.FiniteSet(-2) or 0 not in sp.Interval.open(-2, sp.oo):
        raise SystemExit(f"{card}: invalid coefficient domain")
    checked.add(card)

    card = "exact"
    potential = x**2*y + 3*x + 2*y**2
    equal(card, potential.diff(x), 2*x*y+3)
    equal(card, potential.diff(y), x**2+4*y)
    equal(card, potential.subs({x: 1, y: 1}), 6)
    equal(card, potential.diff(y).subs({x: 1, y: 1}), 5)

    card = "exact integrating factor"
    m, n = 3*y+4*x, x
    equal(card, (m.diff(y)-n.diff(x))/n, 2/x)
    potential = x**3*y+x**4
    equal(card, potential.diff(x), x**2*m)
    equal(card, potential.diff(y), x**2*n)

    card = "fundamental"
    for solution in [exp(2*t), exp(-2*t)]:
        scalar(card, [-4, 0, 1], solution)
    equal(card, sp.wronskian([exp(2*t), exp(-2*t)], t), -4)
    scalar(card, [-4, 0, 1], (exp(2*t)+exp(-2*t))/2, initial=(0, [1, 0]))

    equal("wronskian", sp.wronskian([t**2, t**3], t), t**4)
    scalar("abel", [-2/t, 1], 3*t**2, initial=(1, [3]))

    card = "reduction"
    equal(card, sp.wronskian([t, t**2], t), t**2)
    for solution in [t, t**2]:
        scalar(card, [2, -2*t, t**2], solution)

    equal("higher-theory", sp.wronskian([1, t, t**2], t), 2)
    scalar("higher-theory", [0, 0, 0, 1], t**3+2*t**2-t+2, 6, (0, [2, -1, 4]))
    scalar("real-roots", [-6, 1, 1], exp(2*t), initial=(0, [1, 2]))
    scalar("complex-roots", [13, 4, 1], 2*exp(-2*t)*sin(3*t), initial=(0, [0, 6]))
    scalar("repeated-roots", [9, -6, 1], (2-5*t)*exp(3*t), initial=(0, [2, 1]))

    card = "higher-homogeneous"
    basis = [cos(2*t), t*cos(2*t), sin(2*t), t*sin(2*t)]
    for solution in basis:
        scalar(card, [16, 0, 8, 0, 1], solution)
    if sp.wronskian(basis, t).subs(t, 0) == 0:
        raise SystemExit(f"{card}: dependent basis")

    scalar("undetermined", [-1, 0, 1], -3*t+2, 3*t-2)
    scalar("resonance", [4, -4, 1], 4*t**2*exp(2*t), 8*exp(2*t))
    scalar("higher-undetermined", [0, -1, 0, 1], -4*t+3*t*exp(t), 4+6*exp(t))
    scalar("annihilator", [4, 0, 1], 12*cos(2*t))
    scalar("annihilator", [4, 0, 1], 3*t*sin(2*t), 12*cos(2*t))

    card = "variation-second"
    first, second, forcing = exp(t), exp(-t), exp(-t)
    equal(card, sp.wronskian([first, second], t), -2)
    w_matrix = matrix([[first, second], [first.diff(t), second.diff(t)]])
    equal(card, w_matrix * matrix([exp(-2*t)/2, -sp.Rational(1, 2)]), matrix([0, forcing]))
    scalar(card, [-1, 0, 1], -t*exp(-t)/2, forcing)

    card = "variation-higher"
    basis = [sp.S.One, t, t**2/2]
    w_matrix = matrix([[f.diff(t, n) for f in basis] for n in range(3)])
    equal(card, w_matrix * matrix([t/2, -1, 1/t]), matrix([0, 0, 1/t]))
    scalar(card, [0, 0, 0, 1], t**2*log(t)/2-3*t**2/4, 1/t)

    card = "matrix-algebra"
    a = matrix([[3, -2], [1, 1]])
    equal(card, a.det(), 5)
    equal(card, a * matrix([[1, 2], [-1, 3]])/5, sp.eye(2))
    equal(card, a * matrix([1, -2]), matrix([7, -1]))

    card = "eigendata"
    a = matrix([[4, -2], [1, 1]])
    first, second = matrix([1, 1]), matrix([2, 1])
    equal(card, a.trace(), 5)
    equal(card, a.det(), 6)
    equal(card, a * first, 2*first)
    equal(card, a * second, 3*second)
    equal(card, first.row_join(second).det(), -1)

    system("system-theory", sp.diag(t, -1), matrix([2*exp(t**2/2), -3*exp(-t)]),
           initial=(0, matrix([2, -3])))

    a = matrix([[1, 2], [0, 3]])
    system("distinct", a, 2*exp(t)*matrix([1, 0])+exp(3*t)*matrix([1, 1]),
           initial=(0, matrix([3, 1])))

    card = "complex"
    a = matrix([[1, -2], [2, 1]])
    v = matrix([1, -sp.I])
    equal(card, a*v, (1+2*sp.I)*v)
    columns = exp(t)*matrix([[cos(2*t), sin(2*t)], [sin(2*t), -cos(2*t)]])
    system(card, a, columns)
    equal(card, columns.subs(t, 0).det(), -1)

    card = "repeated"
    a = matrix([[2, -3], [0, 2]])
    v, w = matrix([1, 0]), matrix([0, -sp.Rational(1, 3)])
    equal(card, (a-2*sp.eye(2))*v, sp.zeros(2, 1))
    equal(card, (a-2*sp.eye(2))*w, v)
    system(card, a, exp(2*t)*v.row_join(t*v+w))
    system(card, a, exp(2*t)*(v+2*(t*v+w)), initial=(0, v+2*w))

    card = "fundamental-matrix"
    a = sp.diag(2*t, -1)
    phi = sp.diag(exp(t**2), exp(-t))
    psi = sp.diag(exp(t**2-1), exp(1-t))
    system(card, a, phi)
    system(card, a, psi, initial=(1, sp.eye(2)))
    system(card, a, psi*matrix([2, -1]), initial=(1, matrix([2, -1])))

    system("system-undetermined", matrix([[1, 2], [0, 3]]), matrix([-1, -1]), matrix([3, 3]))
    system("system-undetermined resonant", sp.diag(2, -1),
           exp(2*t)*matrix([t, sp.Rational(1, 3)]), exp(2*t)*matrix([1, 1]))

    card = "system-variation"
    a = matrix([[1, -2], [0, -1]])
    phi = matrix([[exp(t), exp(-t)], [0, exp(-t)]])
    forcing = matrix([0, exp(-t)])
    initial = matrix([1, 0])
    integral = matrix([(exp(-2*t)-1)/2, t])
    solution = matrix([(exp(t)+exp(-t))/2+t*exp(-t), t*exp(-t)])
    system(card, a, phi)
    equal(card, phi * integral.diff(t), forcing)
    equal(card, phi * (phi.subs(t, 0).inv() * initial + integral), solution)
    system(card, a, solution, forcing, (0, initial))

    print(f"{len(checked)} formula-sheet examples checked with exact SymPy arithmetic.")


if __name__ == "__main__":
    main()
