"""Generate and verify the original Sign Accuracy Drill collection."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import sympy as sp


t, y, dy, lam = sp.symbols("t y z lambda", real=True)
OUTPUT = Path(__file__).resolve().parents[1] / "src" / "data" / "drills.json"


def tex(expr):
    return sp.latex(expr, mat_str="pmatrix", mat_delim="")


def equation(expr):
    return f"${tex(expr)}$"


def must_equal(actual, expected, label):
    difference = actual - expected
    if isinstance(difference, sp.MatrixBase):
        verified = all(sp.simplify(entry) == 0 for entry in difference)
    else:
        verified = sp.simplify(difference) == 0
    if not verified:
        raise ValueError(f"{label}: {actual!r} != {expected!r}")


def build_drills():
    drills = []

    def add(title, topic, subtopic, question, answer, explanation, category):
        drills.append({
            "id": f"D{len(drills) + 1:02d}",
            "title": title,
            "topic": topic,
            "subtopic": subtopic,
            "question": question,
            "answer": answer,
            "explanation": explanation,
            "category": category,
        })

    for title, entries, expected, reasoning in [
        ("Subtract a negative cross-product", [[2, -3], [5, 1]], 17,
         "The diagonal product is $2$, and the off-diagonal product is $-15$. Subtracting gives $2-(-15)=17$."),
        ("Track two negative factors", [[-2, -4], [-3, 5]], -22,
         "Compute $(-2)(5)-(-4)(-3)=-10-12=-22$. The second product is positive before it is subtracted."),
        ("Expand across a sparse row", [[0, 4, 0], [3, 1, -2], [5, 0, 1]], -52,
         "The only nonzero entry in row one is in column two, which has cofactor sign $-$. The minor is $3-(-10)=13$, giving $-4(13)=-52$."),
        ("Use the last cofactor sign", [[0, 0, -2], [3, 1, 1], [-4, 2, 5]], -20,
         "Position $(1,3)$ has cofactor sign $+$. Its minor is $3(2)-1(-4)=10$, so the determinant is $(-2)(10)=-20$."),
    ]:
        matrix = sp.Matrix(entries)
        must_equal(matrix.det(), expected, title)
        add(title, "matrices", "matrix-algebra", f"Compute the determinant of {equation(matrix)}.",
            equation(expected), reasoning, "Incorrect determinant")

    for title, f, g, expected, reasoning in [
        ("Keep the Wronskian column order", t**2, t**3, t**4,
         r"Compute $t^2(3t^2)-t^3(2t)=t^4$ in the given order."),
        ("Wronskian of opposite exponentials", sp.exp(-2*t), sp.exp(2*t), 4,
         r"The second column derivative has coefficient $+2$ and the first has coefficient $-2$, so $W=2-(-2)=4$."),
        ("Wronskian of sine before cosine", sp.sin(3*t), sp.cos(3*t), -3,
         r"The cosine derivative is $-3\sin3t$. Thus $W=-3\sin^23t-3\cos^23t=-3$."),
        ("Logarithmic Wronskian", t, t*sp.log(t), t,
         r"On $t>0$, $(t\ln t)'=\ln t+1$. The logarithm cancels from $t(\ln t+1)-t\ln t$, leaving $t$."),
    ]:
        must_equal(sp.wronskian([f, g], t), expected, title)
        domain = " Work on $t>0$." if g.has(sp.log) else ""
        add(title, "theory", "wronskian", f"Compute the Wronskian of {equation(f)} followed by {equation(g)}.{domain}",
            equation(expected), reasoning, "Incorrect Wronskian")

    for title, entries, numerator, denominator, reasoning in [
        ("Negate one negative off-diagonal entry", [[2, -3], [1, 4]], [[4, 3], [-1, 2]], 11,
         "The determinant is $2(4)-(-3)(1)=11$. Swap the diagonal entries, negate both off-diagonal entries, and divide by $11$."),
        ("Divide every entry by a negative determinant", [[1, 2], [3, 2]], [[2, -2], [-3, 1]], -4,
         "The determinant is $2-6=-4$. The scalar $-1/4$ multiplies every entry of the adjugate and reverses each nonzero sign."),
        ("Keep the inverse of a shear triangular", [[1, 0], [-5, 1]], [[1, 0], [5, 1]], 1,
         "The determinant is $1$. The lower-left entry changes from $-5$ to $+5$, so the product cancels that entry."),
        ("Invert an anti-diagonal matrix", [[0, -2], [3, 0]], [[0, 2], [-3, 0]], 6,
         "The determinant is $0-(-2)(3)=6$. The diagonal stays zero and the off-diagonal signs reverse before division."),
    ]:
        matrix = sp.Matrix(entries)
        answer = sp.Matrix(numerator) / denominator
        must_equal(matrix.det(), denominator, title)
        must_equal(matrix * answer, sp.eye(2), title)
        add(title, "matrices", "matrix-algebra", f"Find the inverse of {equation(matrix)}.",
            equation(answer), reasoning, "Incorrect matrix inverse")

    for title, expression, order, answer, reasoning in [
        ("Sine with a negative inner derivative", sp.sin(1-3*t), 1, -3*sp.cos(1-3*t),
         r"Differentiate sine to cosine, then multiply by the inner derivative $-3$."),
        ("Cosine carries a minus sign", sp.cos(2*t+1), 1, -2*sp.sin(2*t+1),
         r"The derivative of cosine is negative sine. The inner derivative contributes the additional factor $2$."),
        ("Product rule with cosine", t*sp.cos(t), 1, sp.cos(t)-t*sp.sin(t),
         r"Differentiate $t$ in the first product term and $\cos t$ in the second. The second contribution is $-t\sin t$."),
        ("Differentiate a damped sine twice", sp.exp(-t)*sp.sin(2*t), 2,
         sp.exp(-t)*(-3*sp.sin(2*t)-4*sp.cos(2*t)),
         r"The first derivative is $e^{-t}(2\cos2t-\sin2t)$. The derivative of the exponential and the derivative of $-\sin2t$ each contribute a term $-2e^{-t}\cos2t$."),
    ]:
        must_equal(sp.diff(expression, t, order), answer, title)
        derivative = "first" if order == 1 else "second"
        add(title, "homogeneous", "complex-roots", f"Find the {derivative} derivative of {equation(expression)} with respect to $t$.",
            equation(answer), reasoning, "Incorrect derivative")

    for title, entries, answer, reasoning in [
        ("Trace term with a negative diagonal entry", [[-1, 2], [3, 4]], lam**2 - 3*lam - 10,
         r"The trace is $3$ and the determinant is $(-1)(4)-2(3)=-10$. The coefficient of $\lambda$ is the negative trace."),
        ("Negative off-diagonal entry", [[2, -3], [4, 1]], lam**2 - 3*lam + 14,
         r"The off-diagonal product is $-12$. Subtract it from $(\lambda-2)(\lambda-1)$ to obtain the constant term $14$."),
        ("Zero trace and positive determinant", [[3, -5], [2, -3]], lam**2 + 1,
         r"The terms linear in $\lambda$ cancel, and the determinant is $-9-(-10)=1$."),
        ("Factor a three-dimensional block", [[0, 2, 0], [-3, 1, 0], [1, 4, -2]],
         lam**3 + lam**2 + 4*lam + 12,
         r"Expand along column three. The expression is $(\lambda+2)[\lambda(\lambda-1)+6]$, which expands to $\lambda^3+\lambda^2+4\lambda+12$."),
    ]:
        matrix = sp.Matrix(entries)
        must_equal((lam * sp.eye(matrix.rows) - matrix).det(), answer, title)
        add(title, "matrices", "eigendata",
            rf"For $A={tex(matrix)}$, expand the monic characteristic polynomial $\det(\lambda I-A)$.",
            equation(answer), reasoning, "Incorrect characteristic polynomial")

    for title, f, g, forcing, expected_w, expected, domain, reasoning in [
        ("Variation signs with a negative Wronskian", sp.exp(t), sp.exp(-t), 1, -2,
         [sp.exp(-t)/2, -sp.exp(t)/2], "",
         r"Since $W=-2$, the explicit minus sign in $u_1'=-y_2g/W$ cancels, while $u_2'=y_1g/W$ stays negative."),
        ("Variation with sine in the first column", sp.sin(t), sp.cos(t), 2, -1,
         [2*sp.cos(t), -2*sp.sin(t)], "",
         r"The basis order gives $W=-1$. Substitute into $-y_2g/W$ and $y_1g/W$ in that order."),
        ("Normalize the forcing before Cramer’s rule", 1, t, sp.Rational(-3, 2), 1,
         [3*t/2, sp.Rational(-3, 2)], " The original equation is $2y''=-3$.",
         r"Normalize to $y''=-3/2$. Because $W=1$, the auxiliary equations give $u_2'=-3/2$ and $u_1'=-t u_2'=3t/2$."),
        ("Positive Wronskian with a negative forcing", t, t**2, -1/t, t**2,
         [1/t, -1/t**2], " Work on $t>0$.",
         r"The Wronskian is $t^2$. The explicit minus sign and the negative forcing cancel for $u_1'$, and reinforce the negative sign of $u_2'$."),
    ]:
        matrix = sp.Matrix([[f, g], [sp.diff(f, t), sp.diff(g, t)]])
        must_equal(matrix.det(), expected_w, title)
        must_equal(matrix * sp.Matrix(expected), sp.Matrix([0, forcing]), title)
        forcing_text = "" if "original" in domain else f" and normalized forcing {equation(forcing)}"
        add(title, "scalar-variation", "variation-second",
            rf"Use the ordered basis $y_1={tex(f)}$, $y_2={tex(g)}$" + forcing_text
            + "." + domain + r" Find $W$, $u_1'$ and $u_2'$.",
            rf"$W={tex(expected_w)}$, $u_1'={tex(expected[0])}$, $u_2'={tex(expected[1])}$.",
            reasoning, "Incorrect plus/minus sign")

    for title, entries, eigenvalue, expected, reasoning in [
        ("Normalize an eigenvector with negative imaginary part", [[1, -2], [2, 1]], 1+2*sp.I,
         [1, -sp.I],
         r"The first row is $-2i-2v_2=0$, so $v_2=-i$. The second row then also vanishes."),
        ("Solve a complex eigenvector with a fraction", [[1, 4], [-1, 1]], 1+2*sp.I,
         [1, sp.I/2],
         r"The first row yields $-2i+4v_2=0$, so $v_2=i/2$. The off-diagonal entry is $+4$."),
        ("Use the lower member of a conjugate pair", [[-1, 2], [-2, -1]], -1-2*sp.I,
         [1, -sp.I],
         r"Subtracting the negative-imaginary eigenvalue gives the first row $2i+2v_2=0$. The second component is $-i$."),
        ("Keep real and imaginary parts in the same component", [[3, -2], [4, -1]], 1+2*sp.I,
         [1, 1-sp.I],
         r"The first row gives $(2-2i)-2v_2=0$. Divide by $2$ to get $v_2=1-i$, then verify the second row."),
    ]:
        matrix, answer = sp.Matrix(entries), sp.Matrix(expected)
        must_equal((matrix - eigenvalue * sp.eye(2)) * answer, sp.zeros(2, 1), title)
        add(title, "systems", "complex",
            rf"For $A={tex(matrix)}$ and $\lambda={tex(eigenvalue)}$, find the eigenvector whose first component is $1$.",
            equation(answer), reasoning, "Incorrect eigenvector")

    for title, original, display, multiplier, p, q, domain, reasoning in [
        ("Isolate a forcing after crossing the equals sign",
         (dy-3*y + 2*t, 5), r"$y'-3y+2t=5$", 1, -3, 5-2*t, "",
         r"Subtract $2t$ on both sides to obtain $y'-3y=5-2t$."),
        ("Divide by a negative leading coefficient",
         (-2*dy+4*y, 6*t), r"$-2y'+4y=6t$", -2, -2, -3*t, "",
         r"Divide every term by $-2$. The left coefficient becomes $-2$ and the forcing becomes $-3t$."),
        ("Move a dependent term before dividing",
         (t*dy, 3*y-t**2), r"$ty'=3y-t^2$", t, -3/t, -t, r" Assume $t\ne0$.",
         r"Subtract $3y$ from both sides, then divide by $t$. The coefficient of $y$ is $-3/t$."),
        ("Combine dependent terms across the equality",
         (3*dy-2*y+t, y-4), r"$3y'-2y+t=y-4$", 3, -1, -(t+4)/3, "",
         r"Subtract $y$ and $t$ from both sides. Then $3y'-3y=-4-t$. Divide through by $3$."),
    ]:
        must_equal(original[0] - original[1], multiplier * (dy + p*y - q), title)
        dependent_term = tex(p * y)
        sign = "" if dependent_term.startswith("-") else "+ "
        lhs = f"y' {sign}{dependent_term}"
        add(title, "first-order", "linear", f"Write {display} in the form $y'+p(t)y=q(t)$.{domain}",
            rf"${lhs}={tex(q)}$.", reasoning, "Incorrect standard form")

    return drills


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify that the committed JSON matches the generator")
    args = parser.parse_args()
    drills = build_drills()
    serialized = json.dumps(drills, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text() != serialized:
            raise SystemExit(f"{OUTPUT} differs from the verified generator output")
    else:
        OUTPUT.write_text(serialized)
    print(f"{len(drills)} original sign drills verified with SymPy.")


if __name__ == "__main__":
    main()
