"""Generate and symbolically validate 55 original systems exercises.

Run from any directory with Python 3.10+ and SymPy. Use --check to verify that
the checked-in JSON exactly matches this script's verified output.
"""

import argparse
import json
from pathlib import Path

import sympy as s

T, L = s.symbols("t lambda", real=True)
ZERO = s.S.Zero
OUT = Path(__file__).resolve().parents[1] / "src/data/systems.json"
BANK = []


matrix = s.Matrix


def column(*data):
    return s.Matrix(data)


def simplified(value):
    if isinstance(value, s.MatrixBase):
        return value.applyfunc(lambda entry: s.trigsimp(s.simplify(entry)))
    return s.trigsimp(s.simplify(value))


def require_equal(actual, expected):
    """Check entry-wise identities, including the zero residual of each ODE."""
    residual = simplified(actual - expected)
    if isinstance(residual, s.MatrixBase):
        assert all(entry == 0 for entry in residual), residual
    else:
        assert residual == 0, residual


def latex(value):
    if isinstance(value, s.MatrixBase):
        return s.latex(value, mat_str="bmatrix", mat_delim="")
    return s.latex(value)


def math(raw):
    return f"${raw}$"


def block(raw):
    return f"$${raw}$$ "


def expr(value):
    return math(latex(value))


def equation(left, value):
    return block(left + "=" + latex(value))


def add(number, title, topic, subtopic, source, section, difficulty, minutes,
        question, hints, answer, steps, verify, mistakes, prerequisites=(), tags=(),
        points=4):
    BANK.append({
        "id": f"M{number:03}",
        "title": title,
        "midterm": 2,
        "topic": topic,
        "subtopic": subtopic,
        "tags": list(tags),
        "source": {"style": source, "section": section},
        "difficulty": difficulty,
        "minutes": minutes,
        "points": points,
        "question": question,
        "hints": hints,
        "answer": answer,
        "steps": steps,
        "verify": verify,
        "mistakes": mistakes,
        "prerequisites": list(prerequisites),
        "verification": "symbolic",
    })


def algebra(number, title, subtopic, difficulty, question, hints, answer, steps,
            verify, mistakes, minutes=5, section=None):
    section = section or ("7.2" if subtopic == "matrix-algebra" else "7.3")
    add(number, title, "matrices", subtopic, "Boyce", section, difficulty, minutes,
        question, hints, answer, steps, verify, mistakes,
        prerequisites=("matrix-algebra",) if subtopic == "eigendata" else (),
        points=3)


def matrix_algebra():
    a = matrix([[2, -3], [4, 1]])
    b = matrix([[-1, 2], [3, -2]])
    ab, ba = matrix([[-11, 10], [-1, 6]]), matrix([[6, 5], [-2, -11]])
    require_equal(a*b, ab)
    require_equal(b*a, ba)
    algebra(1, "Order matters in matrix products", "matrix-algebra", "Easy",
            f"Let $A={latex(a)}$ and $B={latex(b)}$. Compute $AB$ and $BA$. Identify an entry that proves they differ.",
            ["Take row 1 of the left matrix dotted with column 1 of the right one.",
             "The leading entries are $2(-1)+(-3)3$ and $(-1)2+2(4)$."],
            equation("AB", ab) + equation("BA", ba),
            ["The first row of $AB$ uses $(2,-3)$ with the two columns of $B$, yielding $(-11,10)$.",
             "The second row uses $(4,1)$ and gives $(-1,6)$.",
             "For $BA$, apply the rows of $B$ to the columns of $A$. The resulting rows are $(6,5)$ and $(-2,-11)$. The $(1,1)$ entries already differ."],
            "Recalculate one entry of each product directly as a row–column dot product.",
            ["Multiplying matching entries", "Reversing the order of the factors"])

    a = matrix([[3, -2], [5, -4]])
    b = column(7, 11)
    inverse = s.Rational(-1, 2)*matrix([[-4, 2], [-5, 3]])
    x = column(3, 1)
    require_equal(a.det(), -2)
    require_equal(a*inverse, s.eye(2))
    require_equal(a*x, b)
    algebra(2, "Inverse with a negative determinant", "matrix-algebra", "Easy",
            f"Find $A^{{-1}}$ for $A={latex(a)}$ and use it to solve $AX={latex(b)}$.",
            [r"For a $2\times2$ matrix, compute $ad-bc$ first.", "Swap the diagonal terms and negate the off-diagonal terms."],
            equation("A^{-1}", inverse) + equation("X", x),
            ["The determinant is $3(-4)-(-2)5=-2$, so the inverse exists.",
             "The adjugate is " + expr(matrix([[-4, 2], [-5, 3]])) + ". Multiply it by $-1/2$.",
             "Left-multiplying the right-hand side by the inverse yields " + expr(x) + "."],
            "Multiply to check $AA^{-1}=I$, then substitute into both original rows.",
            ["Dropping the negative determinant", "Negating the diagonal entries"])

    a = matrix([[1, -2, 3], [2, 1, -1], [4, -3, 5], [-1, 2, -3]])
    x = column(2, -1, 3)
    b = a*x
    r, pivots = a.row_join(b).rref()
    assert pivots == (0, 1)
    special = column(s.Rational(-1, 5), s.Rational(7, 5), 1)
    require_equal(a*special, s.zeros(4, 1))
    require_equal(a*x, b)
    c = s.symbols("c", real=True)
    general = x+c*special
    require_equal(a*general, b)
    require_equal(r[:2, :2], s.eye(2))
    algebra(3, "Consistent system with four equations", "matrix-algebra", "Medium",
            f"Find the complete real solution of $AX=b$ where $A={latex(a)}$ and $b={latex(b)}$.",
            ["Row-reduce the entire augmented matrix.", "There are two pivot columns, so one coordinate is free."],
            equation("X", general) + "Here $c$ is arbitrary.",
            [r"Write the four rows of the augmented matrix $(A\mid b)$.",
             "Replace row 3 by row 3 minus twice row 1 and minus the original row 2. Add row 1 to row 4. The last two rows become zero. Then subtract twice row 1 from row 2.",
             "Complete the reduction to " + expr(r) + ". If $X_3=3+c$, then $X_1=2-c/5$ and $X_2=-1+7c/5$."],
            "Check the base solution against $b$ and verify that the direction vector lies in the null space.",
            ["Forcing the free variable to zero", "Reducing the right-hand column separately"], minutes=8, section="7.3")

    a = matrix([[2, -1, 3], [1, 4, -2], [5, 2, 4]])
    b = column(3, 5, 12)
    require_equal(2*a[0, :] + a[1, :], a[2, :])
    assert 2*b[0] + b[1] == 11 and b[2] == 12
    assert a.rank() == 2 and a.row_join(b).rank() == 3
    algebra(4, "Augmented row contradiction", "matrix-algebra", "Medium",
            f"Decide whether $AX=b$ is solvable for $A={latex(a)}$ and $b={latex(b)}$. Exhibit a decisive row operation.",
            ["Compare row 3 of $A$ with twice row 1 plus row 2.", "Apply the same operation to the augmented right-hand column."],
            "There is no solution. The augmented row reduction produces $0=1$.",
            ["For the coefficient columns, row 3 equals twice row 1 plus row 2.",
             r"The row operation $R_3\leftarrow R_3-2R_1-R_2$ zeros those columns.",
             "In the right-hand column it yields $12-2(3)-5=1$, which contradicts $0=1$."],
            "Any candidate satisfying rows 1 and 2 would give 11 for the left side of row 3, whose required value is 12.",
            ["Using a coefficient row operation only on the left side", "Interpreting a zero coefficient row as automatically redundant"], section="7.3")

    a = matrix([[3, 2, -1], [1, -2, 5], [4, 1, -2]])
    x = column(2, -1, 3)
    b = a*x
    det, inverse = a.det(), a.inv()
    require_equal(a*inverse, s.eye(3))
    require_equal(a*x, b)
    require_equal(3*((-2)*(-2)-5)-2*((-2)-20)-(1-(-8)), det)
    algebra(5, "Cofactors and basis coordinates", "matrix-algebra", "Hard",
            rf"The columns of $A={latex(a)}$ are candidates for a basis of $\mathbb R^3$. Use cofactor expansion to test this and find the coordinates of $b={latex(b)}$ in that basis.",
            ["The first-row cofactor multipliers alternate plus, minus, plus.", "The coordinate vector is a solution of $AX=b$."],
            rf"The columns form a basis because $\det A={det}$. The coordinate vector is " + expr(x) + ".",
            [rf"Expand the determinant as $3(4-5)-2(-2-20)+(-1)(1+8)$ after forming the minors. This gives $\det A={det}$.",
             "A nonzero determinant makes the column-coordinate system uniquely solvable.",
             "Row reduction of the augmented system gives " + expr(a.row_join(b).rref()[0]) + ", hence " + expr(x) + "."],
            "Multiply $AX$ and check it reproduces $b$ exactly.",
            ["Using plus for every cofactor", "Treating the standard coordinates of $b$ as basis coordinates"], minutes=9)


def charpoly(a):
    # det(lambda I - A) ensures the polynomial uses this script's existing symbol.
    actual = (L*s.eye(a.rows)-a).det()
    require_equal(actual, a.charpoly().as_expr().subs(a.charpoly().gen, L))
    return s.expand(actual)


def char_text(a, expected):
    require_equal(charpoly(a), s.prod((L-root)**multiplicity
                                      for root, multiplicity in expected))
    return math(r"p_A(\lambda)=" + latex(charpoly(a))) + "."


def eigendata():
    u, v = column(2, -3, 1), column(1, 4, -2)
    w = 2*u-3*v
    a = matrix.hstack(u, v, w)
    require_equal(a*column(-2, 3, 1), s.zeros(3, 1))
    assert a.rank() == 2
    algebra(6, "Recover a relation between three vectors", "eigendata", "Medium",
            f"Test the independence of $u={latex(u)}$, $v={latex(v)}$, and $w={latex(w)}$. Give a relation and a basis for their span.",
            ["Use the vectors as columns.", r"Solve $\alpha u+\beta v=w$ using two coordinates, then check the third."],
            "$-2u+3v+w=0$. The two vectors $u,v$ form a basis for the span.",
            [r"The first two entries of $\alpha u+\beta v=w$ give $2\alpha+\beta=1$ and $-3\alpha+4\beta=-18$.",
             r"Their determinant is 11, so the equations give $\alpha=2,\ \beta=-3$ uniquely.",
             "The third entry agrees. The nonzero two-row minor also shows that $u,v$ are independent."],
            "Check the relation in all three coordinates.",
            ["Declaring the first two vectors dependent because the full set is dependent"])

    a = matrix([[3, -2], [-6, 2]])
    p = charpoly(a)
    e1, e2 = column(1, 2), column(2, -3)
    require_equal(p, (L+1)*(L-6))
    require_equal(a*e1, -e1)
    require_equal(a*e2, 6*e2)
    algebra(7, "Trace and determinant checks for two eigenvalues", "eigendata", "Medium",
            f"For $A={latex(a)}$, find eigenvalues and one eigenvector for each. Verify the eigenvalue sum and product.",
            [r"Use $p_A(\lambda)=\lambda^2-\operatorname{tr}(A)\lambda+\det A$.", r"Use the first row of $A-\lambda I$ to read each vector direction."],
            r"$\lambda=-1$ with eigenvector " + expr(e1) + r" and $\lambda=6$ with eigenvector " + expr(e2) + ".",
            ["The trace is 5 and the determinant is $6-12=-6$.",
             r"The polynomial $\lambda^2-5\lambda-6$ factors as $(\lambda+1)(\lambda-6)$.",
             r"For $\lambda=-1$, the first row gives $4x-2y=0$. For $\lambda=6$ it gives $-3x-2y=0$. The second row agrees in each case."],
            "Compute $Av$ for both vectors. Independently check $-1+6=5$ and $(-1)6=-6$.",
            ["Using the trace as the constant term", r"Negating only one diagonal term in $A-\lambda I$"])

    a = matrix([[1, 4], [-1, 1]])
    z = 1+2*s.I
    v = column(2, s.I)
    require_equal(charpoly(a), (L-1)**2+4)
    require_equal(a*v, z*v)
    require_equal(a*s.conjugate(v), s.conjugate(z*v))
    algebra(8, "Eigenvectors across a conjugate pair", "eigendata", "Medium",
            f"Find the complex eigenvalues and eigenvectors of $A={latex(a)}$. Choose each vector with first entry 2.",
            [r"The characteristic equation is $(\lambda-1)^2=-4$.", "For $1+2i$, solve $-2ix+4y=0$."],
            "The eigenpairs are $1+2i$ with " + expr(v) + " and $1-2i$ with " + expr(s.conjugate(v)) + ".",
            [r"Form $p_A(\lambda)=(\lambda-1)^2+4$ from the determinant.",
             "For the upper root $1+2i$, the first row of $A-(1+2i)I$ gives $y=ix/2$. Choosing $x=2$ makes $y=i$.",
             "Since $A$ is real, conjugating $Av=(1+2i)v$ gives the second pair."],
            "Multiply by $A$ for the upper eigenpair, then conjugate that identity.",
            ["Losing the sign of $i^2$", "Conjugating the eigenvalue without conjugating the vector"], minutes=7)

    a = matrix([[0, 4], [-1, 4]])
    b = a-2*s.eye(2)
    v, w = column(2, 1), column(-1, 0)
    require_equal(charpoly(a), (L-2)**2)
    require_equal(b*v, s.zeros(2, 1))
    require_equal(b*w, v)
    assert b.rank() == 1
    algebra(9, "Build and verify a generalized eigenvector", "eigendata", "Hard",
            f"For $A={latex(a)}$, find its eigenvalue, a corresponding eigenvector beginning with 2, and a generalized eigenvector with second entry zero.",
            ["The characteristic polynomial is a perfect square.", r"Use $(A-\lambda I)w=v$ to determine the first entry."],
            r"$\lambda=2$, " + math("v="+latex(v)) + ", " + math("w="+latex(w)) + ".",
            [r"The trace is 4 and the determinant is 4, so the polynomial is $(\lambda-2)^2$.",
             "The first row of $A-2I$ requires $-2v_1+4v_2=0$. Setting $v_1=2$ gives $v_2=1$.",
             "With $w_2=0$, the first row of $(A-2I)w=v$ gives $-2w_1=2$. The second row $-w_1=1$ agrees."],
            "Check $(A-2I)v=0$ and $(A-2I)w=v$ independently.",
            ["Reusing the homogeneous kernel equation for $w$", "Changing the scale of $v$ midway through solving for $w$"], minutes=8)

    a = matrix([[2, 0, -2], [-1, 3, 1], [0, 0, -1]])
    require_equal(charpoly(a), (L-2)*(L-3)*(L+1))
    vectors = [column(1, 1, 0), column(0, 1, 0), column(8, -1, 12)]
    for eigenvalue, vector in zip((2, 3, -1), vectors):
        require_equal(a*vector, eigenvalue*vector)
    assert matrix.hstack(*vectors).det() != 0
    algebra(10, "Exact diagonalization of a three-dimensional matrix", "eigendata", "Hard",
            f"Find a diagonalization $A=PDP^{{-1}}$ for $A={latex(a)}$. Use the diagonal ordering $2,3,-1$.",
            ["Expand $p_A$ using its last row.", "Keep the columns of $P$ in the same order as the diagonal entries of $D$."],
            equation("P", matrix.hstack(*vectors)) + equation("D", s.diag(2, 3, -1)),
            [r"Expanding along the last row gives $(\lambda+1)(\lambda-2)(\lambda-3)$.",
             r"For $\lambda=2$, the last row gives $z=0$ and the middle row gives $y=x$. For $\lambda=3$, the equations require $x=z=0$.",
             r"For $\lambda=-1$, the first equation gives $3x=2z$, and the second gives $-x+4y+z=0$. Choose $z=12$.",
             "The three displayed eigenvectors are independent. Stack them in the requested order and use $AP=PD$."],
            r"Verify the column identities in $AP=PD$ and test $\det P\ne0$.",
            ["Mixing the eigenvalue order in $P$ and $D$", "Assuming a zero last row removes every constraint"], minutes=10)


def system_statement(a, component=False, forcing=None, initial=None, domain="all real $t$"):
    if component:
        names = s.symbols("x y z")[:a.rows]
        rhs = a*matrix(names)
        if forcing is not None:
            rhs += forcing
        body = block(r"\begin{aligned}" +
                     r"\\".join(f"{name}' &={latex(rhs[i])}"
                                 for i, name in enumerate(names)) + r"\end{aligned}")
    else:
        right = latex(a) + "X"
        if forcing is not None:
            right += "+" + latex(forcing)
        body = block("X'=" + right)
    if initial is None:
        return body + f" Work on {domain}."
    t0, x0 = initial
    return body + f" with $X({latex(t0)})={latex(x0)}$. Work on {domain}."


def solve_constants(phi, initial, particular=None):
    if initial is None:
        return None, None
    t0, x0 = initial
    target = x0 if particular is None else x0-particular.subs(T, t0)
    c = simplified(phi.subs(T, t0).inv()*target)
    expression = phi*c if particular is None else phi*c+particular
    require_equal(expression.subs(T, t0), x0)
    return c, expression


def verify_fundamental(a, phi, det_expected, domain=s.S.Reals):
    require_equal(phi.diff(T), a*phi)
    require_equal(phi.det(), det_expected)
    assert s.solveset(det_expected, T, domain=domain) == s.EmptySet
    require_equal(s.diff(det_expected, T), s.trace(a)*det_expected)


def columns_answer(phi):
    # Keep repeated exponential factors visible in the basis representation so
    # the general solution can be checked by inspecting its individual modes.
    return equation("X(t)", phi*matrix(s.symbols(f"c_1:{phi.cols+1}"))) + " The constants are arbitrary."


def initial_answer(phi, initial, steps, particular=None):
    constants, solution = solve_constants(phi, initial, particular)
    if initial is None:
        return columns_answer(phi) if particular is None else (
            equation("X(t)", phi*matrix(s.symbols(f"c_1:{phi.cols+1}")) + particular)
            + " The constants are arbitrary.")
    t0, x0 = initial
    suffix = "" if particular is None else r"-X_p(" + latex(t0) + ")"
    steps.append("Impose the initial condition by solving "
                 + math(r"\Phi(" + latex(t0) + ")c=" + latex(x0) + suffix)
                 + ". The constant vector is " + expr(constants) + ".")
    return equation("X(t)", solution)


def mode_basis_step(phi):
    columns = [math(f"X_{i+1}(t)=" + latex(phi[:, i])) for i in range(phi.cols)]
    return "The mode columns are " + ", ".join(columns) + "."


def mode_check(phi):
    return "Check each mode satisfies $X_j'=AX_j$. The nonzero determinant is " + expr(simplified(phi.det())) + "."


def distinct(number, title, roots, p_values, *, initial=None, behavior=None,
             style="Zill", difficulty="Medium", component=False):
    p = matrix(p_values)
    a = simplified(p*s.diag(*roots)*p.inv())
    phi = p*s.diag(*(s.exp(root*T) for root in roots))
    verify_fundamental(a, phi, p.det()*s.exp(sum(roots)*T))
    for i, eigenvalue in enumerate(roots):
        require_equal(a*p[:, i], eigenvalue*p[:, i])
        assert (a-eigenvalue*s.eye(a.rows)).rank() == a.rows-1
    poly = char_text(a, [(root, 1) for root in roots])
    factors = latex(s.prod(L-root for root in roots))
    question = ("Solve the initial-value problem." if initial else "Find the general solution.") + " "
    question += system_statement(a, component, initial=initial)
    if behavior:
        question += r" Describe the behavior as $t\to\infty$."
    vectors = [math(f"v_{i+1}=" + latex(p[:, i])) for i in range(a.rows)]
    steps = [
        rf"The characteristic polynomial is {poly} In fact $p_A(\lambda)={factors}$, so the eigenvalues are " + ", ".join(expr(root) for root in roots) + ".",
        r"For each eigenvalue, row-reduce $A-\lambda I$ and take a nonzero kernel vector. In the same order these are " + ", ".join(vectors) + ".",
        "Multiply each eigenvector by its exponential mode. " + mode_basis_step(phi)
        + " Distinct eigenvalues give independent columns.",
    ]
    answer = initial_answer(phi, initial, steps)
    if behavior:
        answer += " " + behavior
        steps.append("Compare the rates of the exponential modes. " + behavior)
    add(number, title, "systems", "distinct", style, "8.2.1" if style == "Zill" else "7.5",
        difficulty, 12 if a.rows == 3 else 8, question,
        ["Factor the characteristic polynomial before choosing eigenvectors.",
         "Use each eigenvector as the constant direction of a separate exponential mode."
         + (" Use the initial condition to determine the coefficients." if initial else "")],
        answer, steps, mode_check(phi) + (" Substitute the initial time in the reported solution." if initial else ""),
        ["Pairing an eigenvector with the wrong eigenvalue", "Solving for initial constants in component order rather than mode order"],
        ("eigendata", "system-theory"),
        ("eigendata", "system-theory") if difficulty == "Mixed" else ())


def complex_modes(a, real_part, imag_part, p, q, real_mode=None):
    z = real_part+s.I*imag_part
    v = p+s.I*q
    require_equal(a*v, z*v)
    require_equal(a*s.conjugate(v), s.conjugate(z*v))
    theta = imag_part*T
    radial = s.exp(real_part*T)
    phi = matrix.hstack(radial*(p*s.cos(theta)-q*s.sin(theta)),
                        radial*(p*s.sin(theta)+q*s.cos(theta)))
    base = matrix.hstack(p, q)
    spectrum_sum = 2*real_part
    if real_mode:
        eigenvalue, w = real_mode
        require_equal(a*w, eigenvalue*w)
        phi = phi.row_join(s.exp(eigenvalue*T)*w)
        base = base.row_join(w)
        spectrum_sum += eigenvalue
    verify_fundamental(a, phi, base.det()*s.exp(spectrum_sum*T))
    return phi, v


def complex_case(number, title, real_part, imag_part, basis, *, real_root=None,
                 initial=None, style="Zill", difficulty="Medium", component=False, behavior=None,
                 ask_frequency=False):
    base = matrix(basis)
    rotation = matrix([[real_part, imag_part], [-imag_part, real_part]])
    j = rotation if real_root is None else s.diag(rotation, real_root)
    a = simplified(base*j*base.inv())
    real_mode = None if real_root is None else (real_root, base[:, 2])
    p, q = base[:, 0], base[:, 1]
    phi, v = complex_modes(a, real_part, imag_part, p, q, real_mode)
    z = real_part+s.I*imag_part
    roots = [(z, 1), (s.conjugate(z), 1)]
    if real_root is not None:
        roots.append((real_root, 1))
    poly = char_text(a, roots)
    paired_factor = (L-real_part)**2+imag_part**2
    factorization = paired_factor if real_root is None else (L-real_root)*paired_factor
    if initial:
        question = "Solve the initial-value problem using real-valued modes. "
    else:
        question = "Find the general real-valued solution. "
    question += system_statement(a, component, initial=initial)
    if behavior:
        question += " Describe the long-term behavior."
    if ask_frequency:
        question += " Give the angular frequency and the period of the oscillatory factors."
    eigenvector_step = ("For the upper-half-plane root " + expr(z)
                        + r", solve $(A-\lambda I)v=0$. A choice is " + expr(v)
                        + ", with real part " + expr(p) + " and imaginary part " + expr(q) + ".")
    if real_mode:
        eigenvector_step += " The real root " + expr(real_root) + " has eigenvector " + expr(base[:, 2]) + "."
    steps = [
        "The characteristic polynomial is " + poly + " A real factorization is " + expr(factorization) + ".",
        eigenvector_step,
        "Take the real and imaginary parts of $e^{(a+bi)t}(p+iq)$. The resulting columns are "
        r"$e^{at}(p\cos bt-q\sin bt)$ and $e^{at}(p\sin bt+q\cos bt)$. "
        + mode_basis_step(phi),
    ]
    answer = initial_answer(phi, initial, steps)
    if behavior:
        answer += " " + behavior
        steps.append("The factor " + expr(s.exp(real_part*T)) + " controls the amplitude of the oscillatory pair. " + behavior)
    if ask_frequency:
        period = 2*s.pi/imag_part
        result = "The angular frequency is " + expr(imag_part) + " and the oscillatory period is " + expr(period) + "."
        steps.append("The trigonometric factors have argument " + expr(imag_part*T) + ". " + result)
        answer += " " + result
    add(number, title, "systems", "complex", style, "8.2.3" if style == "Zill" else "7.6",
        difficulty, 13 if a.rows == 3 else 9, question,
        ["A real matrix has conjugate eigenvalues.", r"Write the upper eigenvector as $p+iq$ and distribute $\cos bt+i\sin bt$ carefully."],
        answer, steps, mode_check(phi) + (" Substitute the initial time in the reported solution." if initial else ""),
        ["Dropping the minus sign in the real part", "Taking the imaginary part of the eigenvalue as a growth rate"],
        ("eigendata", "system-theory"),
        ("eigendata", "distinct") if difficulty == "Mixed" else ())


def repeated(number, title, j_values, p_values, *, initial=None, component=False,
             style="Zill", difficulty="Hard", normalization=""):
    j, p = matrix(j_values), matrix(p_values)
    n = j.rows
    a = simplified(p*j*p.inv())
    roots = [j[i, i] for i in range(n)]
    expected = [(root, roots.count(root)) for root in dict.fromkeys(roots)]
    poly = char_text(a, expected)
    n_part = j-s.diag(*roots)
    exp_j = sum((n_part**k*T**k/s.factorial(k) for k in range(n)), s.zeros(n))
    phi = simplified(p*s.diag(*(s.exp(root*T) for root in roots))*exp_j)
    verify_fundamental(a, phi, p.det()*s.exp(sum(roots)*T))
    chains = []
    for i, root in enumerate(roots):
        predecessor = i > 0 and j[i-1, i] != 0
        target = p[:, i-1] if predecessor else s.zeros(n, 1)
        require_equal((a-root*s.eye(n))*p[:, i], target)
        if not predecessor:
            chains.append([i])
        else:
            chains[-1].append(i)
    for root, _ in expected:
        given_dimension = sum(roots[chain[0]] == root for chain in chains)
        assert n-(a-root*s.eye(n)).rank() == given_dimension
    if initial:
        question = "Find the eigenspace dimensions and solve the initial-value problem. "
    else:
        question = "Find the eigenspace dimensions and the general solution. "
    question += system_statement(a, component, initial=initial)
    if normalization:
        question += " " + normalization
    chain_steps = []
    for chain in chains:
        root = roots[chain[0]]
        chain_steps.append(
            "For " + math(r"\lambda=" + latex(root)) + ", a kernel vector is "
            + math(f"v_{chain[0]+1}=" + latex(p[:, chain[0]])) + ".")
        for prev, k in zip(chain, chain[1:]):
            chain_steps.append("Solve " + math(r"(A-\lambda I)v_" + str(k+1) + "=v_" + str(prev+1))
                               + " to obtain " + math(f"v_{k+1}=" + latex(p[:, k])) + ".")
    dims = ", ".join(math(r"\dim E_{" + latex(root) + "}="
                          + str(sum(roots[chain[0]] == root for chain in chains)))
                     for root, _ in expected)
    factorization = latex(s.prod((L-root)**count for root, count in expected))
    steps = ["The characteristic polynomial is " + poly + " Its factorization is "
             + math(factorization) + ". Row reduction gives " + dims + "."]
    steps.extend(chain_steps)
    mode_description = "Use one pure exponential for each independent eigenvector. "
    if any(len(chain) > 1 for chain in chains):
        mode_description += r"A chain of length two contributes $e^{\lambda t}v$ and $e^{\lambda t}(w+tv)$. "
    if any(len(chain) > 2 for chain in chains):
        mode_description += r"For the third vector $q$, add $e^{\lambda t}(q+tw+t^2v/2)$. "
    steps.append(mode_description + mode_basis_step(phi))
    answer = "Eigenspace dimensions are " + dims + ". " + initial_answer(phi, initial, steps)
    add(number, title, "systems", "repeated", style, "8.2.2" if style == "Zill" else "7.8",
        difficulty, 15 if n == 3 else 9, question,
        ["Find the geometric multiplicity before looking for a generalized vector.",
         r"A chain satisfies $(A-\lambda I)w=v$, then $(A-\lambda I)q=w$ if a third vector is needed."],
        answer, steps, mode_check(phi) + " Check every displayed generalized eigenvector equation.",
        ["Assuming a repeated root supplies multiple independent eigenvectors", "Omitting $t^2/2$ in a length-three chain"],
        ("eigendata", "system-theory"),
        ("fundamental-matrix", "eigendata") if difficulty == "Mixed" else ())


def homogeneous_cases():
    distinct(11, "Two real modes with a nonzero initial condition", (-2, 3), [[1, 2], [2, -1]],
             initial=(ZERO, column(1, 4)), component=True)
    distinct(12, "Three distinct real eigenvalues", (-1, 2, 4), [[1, 1, 0], [0, 1, 1], [0, 0, 1]],
             difficulty="Hard")
    distinct(13, "An initial condition away from the origin", (-1, 2), [[1, 1], [1, 0]],
             initial=(s.Integer(1), column(3, 2)))
    distinct(14, "A constant mode and an exponentially growing mode", (0, 5), [[1, 1], [-2, 3]],
             component=True, behavior="Solutions on the zero-eigenvalue line are constant. Every solution with a nonzero growing-mode coefficient is unbounded.")
    distinct(15, "A saddle with a decaying initial trajectory", (-3, 2), [[1, 2], [1, 1]],
             initial=(ZERO, column(3, 3)), difficulty="Mixed",
             behavior="This initial condition lies on the decaying eigendirection, so its solution tends to zero.")
    distinct(16, "Two decay rates in a real system", (-5, -1), [[2, -1], [1, 1]],
             style="Boyce", behavior="All solutions tend to zero. The $e^{-t}$ mode dominates when its coefficient is nonzero.")
    distinct(17, "A real system with an equilibrium direction", (-2, 0, 1),
             [[1, 0, 1], [1, 1, 0], [0, 1, 0]], initial=(ZERO, column(0, 2, 1)),
             difficulty="Hard", component=True)
    distinct(18, "Two growing real modes", (1, 4), [[1, 0], [3, 1]],
             behavior="Every nonzero solution grows without bound. The $e^{4t}$ direction dominates unless its coefficient is zero.",
             style="Boyce")

    complex_case(19, "Real basis of a damped rotation", -2, 3, [[1, 1], [0, 1]], component=True)
    complex_case(20, "A rotation with a prescribed initial state", 0, 2, [[2, 0], [0, 1]],
                 initial=(ZERO, column(-1, 3)))
    complex_case(21, "A real mode beside a conjugate pair", 1, 2, [[1, 0, 1], [0, 1, -1], [0, 0, 1]],
                 real_root=-2, difficulty="Mixed")
    complex_case(22, "Complex pair and an initial state at a nonzero time", -1, 1,
                 [[1, -1], [1, 1]], initial=(s.pi/2, column(2, -1)), difficulty="Hard")
    complex_case(23, "Signed off-diagonal entries in an oscillatory IVP", 2, 1, [[1, 2], [1, 1]],
                 initial=(ZERO, column(1, -2)), component=True, difficulty="Hard")
    complex_case(24, "Separate bounded and unbounded modes", 0, 3, [[1, 1, 0], [1, 0, 1], [0, 0, 1]],
                 real_root=2, style="Boyce", difficulty="Mixed",
                 behavior="The oscillatory modes are bounded. A nonzero coefficient of $e^{2t}$ makes the trajectory unbounded.")
    complex_case(25, "Angular frequency in a real system", 3, 4, [[2, 0], [0, 1]],
                 component=True, ask_frequency=True)
    complex_case(26, "Oscillatory decay from two initial components", -3, 2, [[1, 0], [1, 1]],
                 initial=(ZERO, column(-2, 5)))

    repeated(27, "Two-dimensional defective eigenvalue", [[1, 1], [0, 1]], [[1, 0], [-2, 1]],
             initial=(ZERO, column(2, -1)), component=True)
    repeated(28, "A generalized eigenvector with negative entries", [[-2, 1], [0, -2]], [[2, -1], [1, 0]],
             normalization="Choose $v_1$ with first entry 2 and $v_2$ with second entry zero.")
    repeated(29, "Repeated eigenvalue with a two-dimensional eigenspace",
             [[2, 0, 0], [0, 2, 0], [0, 0, -1]], [[1, 0, 1], [0, 1, -1], [0, 0, 1]],
             difficulty="Hard")
    repeated(30, "Length-three eigenvector chain",
             [[-1, 1, 0], [0, -1, 1], [0, 0, -1]], [[1, 0, 0], [1, 1, 0], [0, 0, 1]],
             initial=(ZERO, column(1, 3, 2)), difficulty="Mixed")
    repeated(31, "One defective root and one simple root",
             [[-1, 1, 0], [0, -1, 0], [0, 0, 3]], [[1, 0, 1], [0, 1, 0], [0, 0, 1]],
             initial=(ZERO, column(2, -1, 1)), difficulty="Mixed", component=True)
    repeated(32, "Nilpotent system and a linear-in-time mode", [[0, 1], [0, 0]],
             [[1, -1], [2, -1]], component=True)
    repeated(33, "Three equal eigenvalues and two independent eigenvectors",
             [[1, 1, 0], [0, 1, 0], [0, 0, 1]], [[1, 1, 0], [1, 0, 0], [0, 0, 1]],
             style="Boyce", difficulty="Mixed")


def system_theory():
    a = matrix([[1/T, -1/T], [0, -2/T]])
    x1, x2 = column(T, 0), column(s.Rational(1, 3)/T**2, T**-2)
    phi = matrix.hstack(x1, x2)
    verify_fundamental(a, phi, 1/T, s.Interval.open(0, s.oo))
    initial = (s.Integer(2), column(3, 3))
    determinant = simplified(phi.det())
    steps = [
        "Differentiate the two proposed columns and compute $A(t)X_j(t)$ separately. "
        + equation("X_1'(t)=A(t)X_1(t)", x1.diff(T))
        + equation("X_2'(t)=A(t)X_2(t)", x2.diff(T)),
        "The column determinant is " + expr(determinant) + ", which is nonzero for $t>0$.",
        r"The coefficients are continuous on $(0,\infty)$. Existence and uniqueness on that interval let the two independent columns span the two-dimensional solution space.",
    ]
    answer = "The given columns form a fundamental set. " + initial_answer(phi, initial, steps)
    add(34, "Prove a proposed Euler-system basis", "systems", "system-theory", "Zill", "8.1",
        "Mixed", 11,
        "Check that " + math("X_1="+latex(x1)) + " and " + math("X_2="+latex(x2))
        + " form a fundamental set. Then solve the IVP. "
        + system_statement(a, initial=initial, domain="$t>0$"),
        ["A valid column must satisfy the ODE and the columns must be independent.", "Evaluate the basis at $t=2$ to impose the data."],
        answer, steps, "Recheck each derivative and evaluate the final answer at $t=2$.",
        ["Checking independence without checking the ODE", "Crossing the singular coefficient at $t=0$"],
        ("matrix-algebra",), ("fundamental-matrix",))

    phi = matrix([[s.exp(T), (T+1)*s.exp(-T)], [0, s.exp(-T)]])
    a = matrix([[1, -2*T-1], [0, -1]])
    verify_fundamental(a, phi, s.S.One)
    proposed = phi[:, 0] + T*phi[:, 1]
    residual = simplified(proposed.diff(T)-a*proposed)
    require_equal(residual, phi[:, 1])
    assert residual[1].is_positive
    add(35, "Test a time-dependent superposition", "systems", "system-theory", "Zill", "8.1",
        "Medium", 7,
        "Given $A(t)="+latex(a)+r"$, check that the columns of $\Phi(t)="+latex(phi)
        +r"$ form a fundamental set for $X'=A(t)X$ on $\mathbb R$. Does "
        +"$Y(t)=X_1(t)+tX_2(t)$ also solve the system?",
        ["Differentiate $tX_2$ with the product rule.", "Use the determinant of the proposed column matrix for independence."],
        "The columns are a fundamental set. The residual for $Y$ is "
        + math("Y'-A(t)Y=X_2(t)") + ", so $Y$ fails to satisfy the equation.",
        ["Direct multiplication and differentiation give "
         + equation(r"\Phi'(t)=A(t)\Phi(t)", phi.diff(T)),
         "The determinant is $e^te^{-t}=1$, so independence holds for every real $t$.",
         "Differentiate $X_1+tX_2$. The terms $X_1'+tX_2'$ equal $A(t)(X_1+tX_2)$, while the product rule adds $X_2$.",
         r"The second entry of $X_2$ is $e^{-t}$, which is positive on $\mathbb R$."],
        "Verify the second coordinate of $Y'-A(t)Y$ is $e^{-t}$.",
        ["Using constant-coefficient superposition with a time-dependent coefficient", "Missing the product-rule term"],
        ("matrix-algebra",), ("fundamental-matrix",))


def constant_modes(p_values, roots):
    p = matrix(p_values)
    a = simplified(p*s.diag(*roots)*p.inv())
    verify_fundamental(a, p*s.diag(*(s.exp(root*T) for root in roots)), p.det()*s.exp(sum(roots)*T))
    return a, p*s.diag(*(s.exp(root*T) for root in roots))


def normalize(number, title, a, phi, t0, basis_step, *,
              tags=(), difficulty="Hard", domain="all real $t$"):
    normal = simplified(phi*phi.subs(T, t0).inv())
    require_equal(normal.subs(T, t0), s.eye(a.rows))
    verify_fundamental(a, normal, simplified(normal.det()))
    add(number, title, "fundamental", "fundamental-matrix", "Boyce", "7.7",
        difficulty, 13 if a.rows == 3 else 9,
        r"Find a fundamental matrix $\Phi(t)$ for the system and then its normalized form "
        + r"$\Psi(t)$ satisfying " + math(r"\Psi("+latex(t0)+")=I") + ". "
        + system_statement(a, domain=domain),
        ["Use a set of independent solution columns.", r"Postmultiply $\Phi(t)$ by the inverse of its value at the normalization time."],
        equation(r"\Phi(t)", phi) + equation(r"\Psi(t)", normal),
        [basis_step,
         "Stack the independent columns to get " + math(r"\Phi(t)="+latex(phi)) + ".",
         "At the normalization time, the inverse of the column matrix is " + expr(phi.subs(T, t0).inv()) + ".",
         "Postmultiply by this constant matrix. The derivative relation survives multiplication by a constant on the right, and the value at the specified time becomes $I$."],
        r"Check $\Psi'=A(t)\Psi$ and the required identity matrix at the normalization time.",
        ["Premultiplying by the inverse instead of postmultiplying", "Normalizing each column separately"],
        ("system-theory", *tags), tuple(tags))


def fundamental_cases():
    a, phi = constant_modes([[1, 2], [1, 1]], (-1, 2))
    normalize(36, "Normalize two exponential columns at zero", a, phi, ZERO,
              "The roots are $-1$ and $2$. Solving the kernel equations gives the directions $(1,1)^T$ and $(2,1)^T$.",
              tags=("distinct",))

    a = matrix([[-1, 4], [-1, -1]])
    phi, _ = complex_modes(a, -1, 2, column(2, 0), column(0, 1))
    normalize(37, "A real normalized matrix from complex modes", a, phi, ZERO,
              r"The roots are $-1\pm2i$. For the upper root, use $(2,i)^T$. The real and imaginary parts of $e^{(-1+2i)t}(2,i)^T$ supply the columns.",
              tags=("complex",), difficulty="Mixed")

    a = matrix([[2, 0], [3, 2]])
    phi = s.exp(2*T) * matrix([[0, s.Rational(1, 3)], [1, T]])
    verify_fundamental(a, phi, -s.exp(4*T)/3)
    normalize(38, "Normalize a defective system at a shifted time", a, phi, s.Integer(1),
              "The repeated eigenvalue is $2$. Take $v=(0,1)^T$ and solve $(A-2I)w=v$ with $w=(1/3,0)^T$. The chain gives $e^{2t}v$ and $e^{2t}(w+tv)$.",
              tags=("repeated",), difficulty="Mixed")

    a, phi = constant_modes([[1, 0, 0], [1, 1, 0], [1, -1, 1]], (0, -2, 3))
    normalize(39, "State transition in three real modes", a, phi, ZERO,
              "The lower triangular $A$ gives roots $0,-2,3$. Solve the corresponding kernel equations to obtain $(1,1,1)^T$, $(0,1,-1)^T$, and $(0,0,1)^T$.",
              tags=("distinct",), difficulty="Mixed")

    phi = matrix([[T**2, T**2], [T, T+1]])
    a = simplified(phi.diff(T)*phi.inv())
    determinant = T**2
    verify_fundamental(a, phi, determinant, s.Interval.open(0, s.oo))
    require_equal(s.trace(a), 2/T)
    add(40, "Determine the valid interval of a solution basis", "fundamental", "fundamental-matrix",
        "Boyce", "7.4", "Hard", 8,
        "For $X'=A(t)X$ with " + math("A(t)="+latex(a)) + ", determine the largest positive interval containing $t=1$ on which "
        + math(r"\Phi(t)="+latex(phi)) + " is a fundamental matrix. Verify its determinant by the trace identity.",
        [r"Check $\Phi'=A(t)\Phi$ on the positive half-line.", r"The Wronskian of a system satisfies $W'=\operatorname{tr}A\,W$."],
        r"The interval is $(0,\infty)$ and " + equation(r"\det\Phi(t)", determinant),
        [r"A coefficient has a pole at $t=0$, so the largest positive interval with continuous coefficients is $(0,\infty)$.",
         "Direct differentiation and multiplication both yield " + expr(phi.diff(T)) + ".",
         "The trace is $2/t$ and $W(1)=1$. Integrating $W'/W=2/t$ gives $W(t)=t^2$ for positive $t$.",
         r"Direct evaluation of $\det\Phi$ agrees, and $t^2>0$ throughout the interval."],
        "Check the determinant at 1 and differentiate it to confirm $W'=(2/t)W$.",
        ["Extending the solution basis across a coefficient pole", "Confusing trace with determinant"],
        ("system-theory", "matrix-algebra"), ("system-theory",))

    a, phi = constant_modes([[2, 1], [1, 1]], (-3, 1))
    x1, x2 = phi[:, 0], phi[:, 1]
    fakes = matrix.hstack(x1, -2*x1)
    require_equal(fakes.diff(T), a*fakes)
    require_equal(fakes.det(), ZERO)
    initial = (ZERO, column(1, 0))
    steps = [
        "Differentiation gives the required ODE for both submitted columns, including the second column because it is $-2$ times the first.",
        "The submitted determinant is zero everywhere. Two proportional columns span only one direction.",
        "Use the second eigenvalue $1$. Solving $(A-I)v=0$ gives $v=(1,1)^T$, hence the replacement is " + expr(x2) + ".",
        "With this replacement the determinant is $e^{-2t}$, positive for every real $t$.",
    ]
    answer = "The corrected second column can be " + expr(x2) + ". " + initial_answer(phi, initial, steps)
    add(41, "Repair two dependent solution columns", "fundamental", "fundamental-matrix",
        "Zill", "8.1", "Mixed", 11,
        "A student proposes " + math(r"\Phi(t)="+latex(fakes)) + " for the following IVP. "
        + "Explain the defect, replace its second column, and solve the IVP. "
        + system_statement(a, initial=initial),
        ["A fundamental matrix needs independent columns.", "Find the eigenvalue missing from the proposed columns."],
        answer, steps, "Check the determinant of the repaired matrix is nonzero and evaluate the solution at zero.",
        ["Accepting a singular matrix of genuine solutions", "Rescaling the first column to repair dependence"],
        ("system-theory", "distinct"), ("distinct", "system-theory"))


def variation(number, title, a, phi, forcing, transformed, primitive, basis_step, *,
              initial=None, domain="all real $t$", style="Zill", component=False, tags=()):
    verify_fundamental(a, phi, simplified(phi.det()))
    require_equal(phi*transformed, forcing)
    require_equal(primitive.diff(T), transformed)
    particular = simplified(phi*primitive)
    require_equal(particular.diff(T), a*particular+forcing)
    steps = [
        basis_step + " The resulting column matrix is " + math(r"\Phi(t)="+latex(phi)) + ".",
        r"Set $X=\Phi u$. Product differentiation and $\Phi'=A(t)\Phi$ give "
        r"$\Phi u'=F$. Solve this matrix relation to get " + equation("u'(t)", transformed),
        "Integrate each transformed component separately, setting the new constants to zero for this particular solution. "
        + equation("u_p(t)", primitive),
        r"Multiply back by $\Phi$. A particular solution is " + equation("X_p(t)", particular)
        + r" The general form is $X=\Phi c+X_p$.",
    ]
    answer = initial_answer(phi, initial, steps, particular)
    if initial:
        _, solution = solve_constants(phi, initial, particular)
        require_equal(solution.diff(T), a*solution+forcing)
    add(number, title, "fundamental", "system-variation", style, "8.3.2" if style == "Zill" else "7.9",
        "Mixed" if tags else "Hard", 15 if a.rows == 3 else 12,
        ("Use variation of parameters to solve the IVP. " if initial else
         "Find the general solution using variation of parameters. ")
        + system_statement(a, component, forcing, initial, domain),
        [r"Take $X=\Phi u$ with a fundamental matrix for the homogeneous system.",
         r"Solve $\Phi u'=F$ or multiply by $\Phi^{-1}$, then integrate and multiply back."],
        answer, steps, "Differentiate $X_p$ to check $X_p'-A(t)X_p=F$. "
        "A full answer must also contain the homogeneous modes or meet the given initial condition.",
        ["Applying the inverse after integration", "Integrating the original forcing vector instead of the transformed vector",
         "Dropping the independent homogeneous modes"],
        ("system-theory", "fundamental-matrix", *tags), tuple(tags))


def forced_variation():
    a, phi = constant_modes([[1, -1], [2, 1]], (1, -2))
    h = column(s.exp(T), T)
    variation(42, "Variation of parameters with two exponential directions", a, phi, phi*h, h,
              column(s.exp(T), T**2/2),
              "The roots of the homogeneous system are $1,-2$, with kernel directions $(1,2)^T$ and $(-1,1)^T$.",
              initial=(ZERO, column(1, -2)), tags=("distinct",))

    a = matrix([[-1, 2], [-2, -1]])
    phi, _ = complex_modes(a, -1, 2, column(1, 0), column(0, 1))
    variation(43, "Variation of parameters through a rotating basis", a, phi,
              column(s.exp(-T), 0), column(s.cos(2*T), s.sin(2*T)),
              column(s.sin(2*T)/2, -s.cos(2*T)/2),
              r"The roots are $-1\pm2i$. Using $(1,i)^T$ with the upper root produces the two real solution columns.",
              tags=("complex",), component=True)

    a = matrix([[1, 1], [0, 1]])
    phi = s.exp(T)*matrix([[1, T], [0, 1]])
    variation(44, "Variation of parameters with a defective basis", a, phi,
              column(0, T*s.exp(T)), column(-T**2, T),
              column(-T**3/3, T**2/2),
              "The repeated root is $1$. Use $v=(1,0)^T$ and $w=(0,1)^T$, which satisfy $(A-I)w=v$.",
              initial=(-s.S.One, column(1, 0)), tags=("repeated",))

    a, phi = constant_modes([[1, 1], [-1, 2]], (-1, 2))
    h = column(1/(1+T), 1/(1+T)**2)
    variation(45, "Logarithmic forcing on a positive-shift interval", a, phi, phi*h, h,
              column(s.log(1+T), -1/(1+T)),
              "For the homogeneous roots $-1,2$, the kernel directions are $(1,-1)^T$ and $(1,2)^T$.",
              domain="$t>-1$", initial=(ZERO, column(1, 2)), tags=("distinct",))

    a, phi = constant_modes([[1, 1, 0], [0, 1, 0], [1, 0, 1]], (-1, 0, 2))
    h = column(s.sin(T), s.exp(-T), 1/(2+T))
    variation(46, "Three-dimensional forcing and a shifted logarithm", a, phi, phi*h, h,
              column(-s.cos(T), -s.exp(-T), s.log(2+T)),
              "The three roots are $-1,0,2$. Corresponding kernel directions are $(1,0,1)^T$, $(1,1,0)^T$, and $(0,0,1)^T$.",
              domain="$t>-2$", tags=("distinct",))

    phi = matrix([[T, 0], [T**2, 1/T]])
    a = simplified(phi.diff(T)*phi.inv())
    h = column(1/T, T)
    variation(47, "Variation of parameters with a variable coefficient matrix", a, phi,
              phi*h, h, column(s.log(T), T**2/2),
              "For $t>0$, the first homogeneous row is $x'=x/t$, giving $x=c_1t$. "
              "The second row is $y'+y/t=3x$. Multiplying by $t$ and integrating gives $y=c_1t^2+c_2/t$.",
              initial=(s.S.One, column(1, 1)), domain="$t>0$", style="Boyce")

    a = matrix([[0, 3], [-3, 0]])
    phi, _ = complex_modes(a, 0, 3, column(1, 0), column(0, 1))
    variation(48, "Forcing along a rotating homogeneous mode", a, phi,
              phi[:, 0], column(1, 0), column(T, 0),
              r"The eigenvalues are $\pm3i$ with upper eigenvector $(1,i)^T$. Their real modes give a rotation matrix.",
              initial=(ZERO, column(0, 2)), tags=("complex",))


def undetermined(number, title, a, phi, forcing, particular, basis_step,
                 trial_steps, hints, *, initial=None, component=False, tags=(), difficulty="Hard"):
    verify_fundamental(a, phi, simplified(phi.det()))
    require_equal(particular.diff(T)-a*particular, forcing)
    steps = [basis_step + " The homogeneous basis matrix is " + expr(phi) + "."]
    steps.extend(trial_steps)
    steps.append("The coefficients give " + equation("X_p(t)", particular)
                 + r" Add the homogeneous solution $\Phi c$.")
    answer = initial_answer(phi, initial, steps, particular)
    if initial:
        _, solution = solve_constants(phi, initial, particular)
        require_equal(solution.diff(T), a*solution+forcing)
    add(number, title, "fundamental", "system-undetermined", "Zill", "8.3.1",
        difficulty, 12 if difficulty in {"Hard", "Mixed"} else 8,
        ("Solve the IVP" if initial else "Find the general solution")
        + " using undetermined coefficients. "
        + system_statement(a, component, forcing, initial),
        hints, answer, steps, "Substitute the trial result into $X_p'-AX_p$ and compare every forcing coefficient.",
        ["Using one scalar trial coefficient for the whole vector",
         "Forgetting a resonant power of time or the homogeneous terms"],
        ("system-theory", *tags), tuple(tags))


def forced_undetermined():
    a, phi = constant_modes([[1, 1], [0, 1]], (2, -1))
    forcing = column(3, -2)
    trial = -a.inv()*forcing
    require_equal(trial, column(s.Rational(-9, 2), -2))
    undetermined(49, "Constant forcing and equilibrium displacement", a, phi, forcing, trial,
                 "The triangular matrix has roots $2,-1$. The corresponding directions are $(1,0)^T$ and $(1,1)^T$.",
                 ["Try a constant vector $b$ so $X_p'=0$.",
                  "The relation $Ab=-F$ gives $-b_2-2=0$ and $2b_1-3b_2+3=0$.",
                  "The second row gives $b_2=-2$ and the first gives $b_1=-9/2$."],
                 ["A constant particular trial has zero derivative.", "Solve $Ab=-F$ row by row."],
                 difficulty="Medium", component=True)

    a, phi = constant_modes([[1, 0], [s.Rational(-1, 2), 1]], (-1, 3))
    f1, f0 = column(4, -2), column(-1, 5)
    u = -a.inv()*f1
    v = a.inv()*(u-f0)
    require_equal(u, column(4, -2))
    require_equal(v, column(-5, 1))
    undetermined(50, "Match vector coefficients of a linear polynomial", a, phi, T*f1+f0, T*u+v,
                 "The roots are $-1,3$. Choose eigenvectors along $(1,-1/2)^T$ and $(0,1)^T$.",
                 ["Try $X_p=tu+v$. Its derivative is $u$.",
                  "Match $t^1$ coefficients to get $Au=-f_1$. The two rows give $u_1=4$, $u_2=-2$.",
                  "Match constant terms to get $Av=u-f_0=(5,-7)^T$. Solving gives $v=(-5,1)^T$."],
                 ["The derivative of the trial is constant.", "Solve for the slope before the intercept."],
                 tags=("distinct",))

    a, phi = constant_modes([[1, 1], [0, 3]], (-2, 1))
    f = column(2, 4)
    q = (3*s.eye(2)-a).inv()*f
    require_equal(q, column(s.Rational(4, 5), 2))
    undetermined(51, "Nonresonant exponential trial and an initial state", a, phi, s.exp(3*T)*f, s.exp(3*T)*q,
                 "The homogeneous roots are $-2,1$ with directions $(1,0)^T$ and $(1,3)^T$.",
                 ["Try $X_p=e^{3t}q$ because 3 is absent from the homogeneous spectrum.",
                  "Cancel $e^{3t}$ to obtain $(3I-A)q=(2,4)^T$.",
                  "The lower row is $2q_2=4$. The upper row is $5q_1-q_2=2$. Hence $q=(4/5,2)^T$."],
                 ["Differentiate the exponent first.", "Use $3I-A$ to solve the vector equation."],
                 initial=(ZERO, column(0, 1)), tags=("distinct",), difficulty="Mixed")

    a, phi = constant_modes([[1, -1], [0, 1]], (2, -1))
    f = column(1, 3)
    trial = s.exp(2*T)*column(4*T-1, 1)
    require_equal(matrix([[1, -1], [0, 1]])*column(4, 3), f)
    undetermined(52, "One resonant and one nonresonant forcing component", a, phi, s.exp(2*T)*f, trial,
                 "The roots are $2,-1$ with eigenvectors $v_1=(1,0)^T$ and $v_2=(-1,1)^T$.",
                 ["Decompose $(1,3)^T=4v_1+3v_2$ and write $X=z_1v_1+z_2v_2$.",
                  "The scalar equations are $z_1'-2z_1=4e^{2t}$ and $z_2'+z_2=3e^{2t}$.",
                  "For the first equation try $a t e^{2t}$, giving $a=4$. For the second try $b e^{2t}$, giving $3b=3$.",
                  "Recombine the particular scalar modes to get $e^{2t}(4t v_1+v_2)$."],
                 ["Project into the eigenbasis to see precisely where resonance occurs.",
                  "The $e^{2t}$ forcing is resonant only in the first scalar equation."],
                 tags=("distinct",), difficulty="Mixed")

    a = matrix([[-1, 2], [-2, -1]])
    phi, _ = complex_modes(a, -1, 2, column(1, 0), column(0, 1))
    f, g = column(3, 1), column(-2, 4)
    coefficient = (-a).row_join(s.eye(2)).col_join((-s.eye(2)).row_join(-a))
    uv = coefficient.inv()*f.col_join(g)
    u, v = uv[:2, :], uv[2:, :]
    require_equal(-a*u+v, f)
    require_equal(-u-a*v, g)
    undetermined(53, "Two forcing vectors for cosine and sine", a, phi, f*s.cos(T)+g*s.sin(T),
                 u*s.cos(T)+v*s.sin(T),
                 r"The homogeneous roots are $-1\pm2i$. Use the real and imaginary parts of $e^{(-1+2i)t}(1,i)^T$.",
                 [r"Try $X_p=u\cos t+v\sin t$, so $X_p'=v\cos t-u\sin t$.",
                  "The cosine and sine relations are $-Au+v=f$ and $-u-Av=g$.",
                  "Eliminate $v=f+Au$ to solve $(-I-A^2)u=g+Af$. This gives " + math("u="+latex(u))
                  + " and then " + math("v="+latex(v)) + "."],
                 ["Keep the minus sign when differentiating cosine.", "The cosine relation gives $v$ in terms of $u$."],
                 tags=("complex",), difficulty="Mixed", component=True)

    a = matrix([[-1, 1], [0, -1]])
    phi = s.exp(-T)*matrix([[1, T], [0, 1]])
    trial = s.exp(-T)*column(3*T**2, 6*T)
    undetermined(54, "Resonant forcing down a Jordan chain", a, phi, s.exp(-T)*column(0, 6), trial,
                 "The root $-1$ is defective. Use the chain $v=(1,0)^T$, $w=(0,1)^T$ with $(A+I)w=v$.",
                 ["The second row is $y'+y=6e^{-t}$. A trial $a t e^{-t}$ gives $a=6$.",
                  "The first row is then $x'+x=6t e^{-t}$. Try $b t^2 e^{-t}$, which gives $2bt e^{-t}$ on the left.",
                  "Match $2b=6$ to obtain $b=3$."],
                 ["Begin with the uncoupled second row.", "The forcing inherited by the first row already contains $t$."],
                 tags=("repeated",), difficulty="Mixed")

    a, phi = constant_modes([[1, 1], [1, -1]], (1, -2))
    v1, v2 = column(1, 1), column(1, -1)
    f0 = column(2, -1)
    constant_trial = -a.inv()*f0
    forcing = f0+T*s.exp(T)*v1+s.exp(-T)*v2
    trial = constant_trial+T**2*s.exp(T)*v1/2+s.exp(-T)*v2
    undetermined(55, "Superpose three different forcing trials", a, phi, forcing, trial,
                 "The homogeneous roots are $1,-2$, with directions $v_1=(1,1)^T$, $v_2=(1,-1)^T$.",
                 ["For the constant forcing, solve $Ab=-f_0$. The result is " + math("b="+latex(constant_trial)) + ".",
                  "Forcing $t e^t v_1$ is resonant. Try $a t^2e^t v_1$, whose derivative minus its image under $A$ is $2a t e^t v_1$. Thus $a=1/2$.",
                  "For forcing $e^{-t}v_2$, use $b e^{-t}v_2$. Its residual is $(-1-(-2))b e^{-t}v_2$, so $b=1$.",
                  "Linearity lets you add the constant, resonant and nonresonant particular terms."],
                 ["Use linearity to split the three forcing terms.", "The component directed along $v_1$ has a resonant exponential rate."],
                 initial=(ZERO, column(1, 1)), tags=("distinct",), difficulty="Mixed")


def build():
    BANK.clear()
    matrix_algebra()
    eigendata()
    homogeneous_cases()
    system_theory()
    fundamental_cases()
    forced_variation()
    forced_undetermined()
    assert [problem["id"] for problem in BANK] == [f"M{n:03}" for n in range(1, 56)]
    assert len({problem["title"] for problem in BANK}) == len(BANK)
    assert sum(problem["source"]["style"] == "Zill" for problem in BANK) == 35
    for topic, count in [("matrices", 10), ("systems", 25), ("fundamental", 20)]:
        assert sum(problem["topic"] == topic for problem in BANK) == count
    return BANK


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify the existing JSON without rewriting it")
    args = parser.parse_args()
    generated = json.dumps(build(), indent=2, ensure_ascii=False) + "\n"
    if args.check:
        if OUT.read_text(encoding="utf-8") != generated:
            raise SystemExit(f"{OUT} differs from the verified generator output.")
    else:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(generated, encoding="utf-8")
    print("Verified 55 systems exercises: 10 matrix/eigendata, 25 homogeneous, 20 fundamental/forced.")


if __name__ == "__main__":
    main()
