"""Generate and verify the original scalar ODE practice exercises.

Run from any directory with Python and SymPy installed. Use --check to run
verification and confirm the committed JSON matches the generated bank.

The exercise formats were checked against Boyce, DiPrima and Meade (11th ed.),
sections 1.2–1.3, 2.1–2.2, 2.4, 2.6, 3.1–3.6 and 4.1–4.4, and Zill (10th ed.),
sections 1.1–1.2, 2.2–2.4 and 4.1–4.6. The questions, coefficients and
solutions here were authored for this bank.

Manual verification covers S021, S022, S023, S025 and S042–S045. Those
items involve classification, theorem hypotheses and conceptual reasoning.
The remaining items have symbolic residual, determinant or identity checks.
The specified real intervals and branch choices were reviewed separately.
"""

import argparse
from collections import Counter
import json
from pathlib import Path

import sympy as sp

x, z, r = sp.symbols("x y r", real=True)
t = sp.symbols("t", positive=True)
w = sp.Function("y")(x)
C = sp.Symbol("C", real=True)
E = sp.exp
I = sp.I
S = sp.sin
K = sp.cos
Q = sp.Rational
P = sp.pi

PROBLEMS = []
BOYCE = {
    4, 8, 14, 20, 22, 23, 25,
    26, 27, 31, 33, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 45,
    49, 54, 56, 65, 70,
    81, 101,
    109, 117, 120, 122, 125,
}
PREREQUISITE_IDS = {
    "linear": ("classification",),
    "separable": ("classification",),
    "exact": ("classification", "separable"),
    "fundamental": ("real-roots",),
    "wronskian": ("fundamental",),
    "abel": ("linear", "wronskian"),
    "reduction": ("linear", "wronskian"),
    "higher-theory": ("fundamental", "wronskian"),
    "real-roots": ("classification",),
    "complex-roots": ("real-roots",),
    "repeated-roots": ("real-roots",),
    "higher-homogeneous": ("real-roots", "complex-roots", "repeated-roots"),
    "undetermined": ("real-roots", "fundamental"),
    "resonance": ("undetermined", "repeated-roots"),
    "higher-undetermined": ("undetermined", "higher-homogeneous"),
    "annihilator": ("resonance", "higher-homogeneous"),
    "variation-second": ("fundamental", "wronskian"),
    "variation-higher": ("higher-theory", "variation-second"),
}
MISTAKES = {
    "linear": ["Incorrect standard form", "Incorrect integral", "Incorrect initial condition"],
    "separable": ["Forgotten equilibrium solution", "Incorrect integral", "Incorrect plus/minus sign"],
    "exact": ["Incorrect derivative", "Incorrect integral", "Incorrect plus/minus sign"],
    "reduction": ["Incorrect Wronskian", "Incorrect integral", "Incorrect standard form"],
    "theory": ["Conceptual misunderstanding", "Incorrect Wronskian", "Incorrect standard form"],
    "homogeneous": ["Incorrect characteristic polynomial", "Incorrect plus/minus sign", "Incorrect initial condition"],
    "coefficients": ["Incorrect trial particular solution", "Forgotten resonance multiplier", "Missing homogeneous solution"],
    "variation": ["Incorrect Wronskian", "Incorrect plus/minus sign", "Incorrect standard form"],
}


def latex(value):
    return sp.latex(value, ln_notation=True)


def math(value):
    return "$" + (value if isinstance(value, str) else latex(value)) + "$"


def display(value):
    return "$$" + (value if isinstance(value, str) else latex(value)) + "$$"


def eq(left, right):
    return sp.Eq(left, right, evaluate=False)


def diff(function, order=1):
    return sp.diff(function, x, order)


def zero(expr):
    candidate = sp.expand(expr).subs(x,t) if expr.has(sp.Abs(x)) else expr
    residual = sp.simplify(candidate)
    if residual != 0 and residual.has(sp.tan(x/2)):
        half = sp.Symbol("half", real=True)
        residual = sp.factor(residual.subs({
            S(x):2*half/(1+half**2),
            K(x):(1-half**2)/(1+half**2),
            sp.tan(x/2):half,
        }, simultaneous=True))
    if residual != 0 and residual.has(sp.cosh, sp.sinh, sp.tanh):
        residual = sp.simplify(residual.rewrite(sp.exp))
    assert residual == 0, expr


def operator(poly, function):
    return sum(coef * diff(function, n) for (n,), coef in sp.Poly(poly, r).terms())


def ivp_latex(values, at):
    return r",\quad ".join(f"y{prime(n)}({latex(at)})={latex(v)}" for n, v in enumerate(values))


def prime(n):
    return "'" * n if n < 4 else f"^{{({n})}}"


def equation_latex(coefficients, forcing):
    terms = []
    for order, coeff in coefficients:
        coeff = sp.factor(coeff)
        if coeff == 0:
            continue
        negative = coeff.could_extract_minus_sign()
        magnitude = -coeff if negative else coeff
        sign = "-" if negative else "+" if terms else ""
        if magnitude == 1:
            formatted = ""
        elif magnitude.is_Add:
            formatted = r"\left(" + latex(magnitude) + r"\right)"
        else:
            formatted = latex(magnitude)
        terms.append(f"{sign}{formatted} y{prime(order)}")
    return " ".join(terms) + "=" + latex(forcing)


def ode_latex(operator_polynomial, forcing=0):
    return equation_latex(((n,coef) for (n,),coef in sp.Poly(operator_polynomial,r).terms()),forcing)


def real_interval(domain):
    return " on " + math(domain) + "."


def rational_check(expr):
    numerator,denominator = sp.fraction(sp.cancel(expr))
    if all(
        term.is_polynomial(x) and all(c.is_Rational for c in sp.Poly(term,x).coeffs())
        for term in (numerator,denominator)
    ):
        return expr
    return None


def record(number, title, topic, subtopic, midterm, sections, difficulty, minutes, points,
           question, hints, answer, steps, verify, mistakes, prerequisites, *, tags=(),
           evidence="symbolic", check=None, check_prompt="Enter the explicit solution y(x)"):
    assert len(PROBLEMS) + 1 == number, number
    style = "Boyce" if number in BOYCE else "Zill"
    source_number = sections[0 if style == "Boyce" else 1]
    problem = {
        "id": f"S{number:03}", "title": title, "midterm": int(midterm), "topic": topic,
        "subtopic": subtopic, "tags": list(tags or [subtopic]),
        "source": {"style": style, "section": source_number},
        "difficulty": difficulty, "minutes": int(minutes), "points": int(points), "question": question,
        "hints": hints, "answer": answer, "steps": steps, "verify": verify,
        "mistakes": MISTAKES[mistakes], "prerequisites": [*PREREQUISITE_IDS.get(subtopic, ()), *prerequisites],
        "verification": evidence,
    }
    if check is not None:
        problem["check"] = {"expected": str(check).replace("**","^"), "variable": "x", "prompt": check_prompt}
    PROBLEMS.append(problem)


def first_order():
    # Distinct integrands include rational, polynomial, logarithmic and trigonometric terms.
    linear = [
        ("Polynomial forcing after standardization", 2, x**2 - 3*x, 0, 1, 3, "(-\\infty,\\infty)"),
        ("A reciprocal on a shifted interval", 3/(x+2), 2/(x+2), 0, -1, x+2, "(-2,\\infty)"),
        ("Variable coefficient with a decaying transient", 4*x, x**2 - 1, 0, 2, 1, "(-\\infty,\\infty)"),
        ("Integrating factor and an interval endpoint", -2/(x-1), sp.log(x-1), 2, 0, x-1, "(1,\\infty)"),
        ("Cosine integrating factor", S(x), K(x), 0, 4, 2, "(-\\infty,\\infty)"),
        ("Shifted exponential input", -3, E(2*x) + x, 0, -2, 1, "(-\\infty,\\infty)"),
        ("Rational coefficient and an arctangent primitive", 2*x/(1+x*x), sp.atan(x)/(1+x*x), 0, 1, 1+x*x, "(-\\infty,\\infty)"),
        ("Gaussian integrating factor with a nonzero initial time", -2*x, x**3 + 1, 1, 1, 4, "(-\\infty,\\infty)"),
    ]
    for n, (title, p, yp, at, value, lead, domain) in enumerate(linear, 1):
        p, yp, lead = map(sp.sympify, (p, yp, lead))
        g = sp.simplify(diff(yp) + p*yp)
        primitive = sp.integrate(p, x)
        mu = sp.simplify(E(primitive))
        transformed = sp.simplify(mu*g)
        antiderivative = sp.simplify(mu*yp)
        cval = sp.simplify((mu*(value-yp)).subs(x, at))
        sol = yp + sp.simplify(cval/mu)
        zero(diff(mu)-p*mu)
        zero(diff(antiderivative)-transformed)
        zero(lead*(diff(sol)+p*sol-g))
        zero(sol.subs(x, at)-value)
        raw_left = (sp.expand(lead * p * z) + lead*sp.Symbol("v"))
        raw = latex(raw_left).replace("v", "y'") + "=" + latex(sp.simplify(lead*g))
        standard = r"y'+\left(" + latex(p) + r"\right)y=" + latex(g)
        record(n, title, "first-order", "linear", 1, ("2.1", "2.3"), "Easy" if n == 1 else "Medium",
               6 + n % 4, 3, "Solve the IVP and give its maximal interval."
               + display(raw + r",\quad " + ivp_latex([value], at)),
               ["Divide by the coefficient of $y'$ where it is nonzero.",
                "Use " + math(r"\mu=e^{\int p(x)\,dx}") + " and combine the left side into one derivative."],
               math(eq(w, sol)) + real_interval(domain),
               ["Put the equation into standard form " + math(standard) + ". The coefficient functions are continuous on "
                + math(domain) + " around the initial point.",
                "Integrate " + math(p) + " to obtain " + math(primitive)
                + ". Use the integrating factor " + math(eq(sp.Symbol("mu"), mu)) + ".",
                "Then " + math(r"\frac{d}{dx}\left[" + latex(mu*w) + r"\right]=" + latex(transformed)) + ". Integrating gives "
                + math(eq(mu*w, antiderivative+C)) + ".",
                "Substitute " + math(ivp_latex([value], at)) + " to get "
                + math(eq(C, cval)) + ". Divide by " + math(mu) + " to obtain " + math(eq(w, sol)) + "."],
               "Differentiate the answer, substitute into the original equation and check "
               + math(ivp_latex([value], at)) + ". Confirm the interval from the normalized coefficients.",
               "linear", ["Differentiate products", "Integrate elementary functions"],
               tags=("linear", "integrating-factor", "initial-value"),check=rational_check(sol))

    # The same IVP is solved in both forms so there is one self-contained crossover.
    potential = (x-2)**3/3 + (z+1)**2/2
    m, ncoef = diff(potential), sp.diff(potential, z)
    branch = -1+sp.sqrt(4-Q(2,3)*(x-2)**3)
    boundary = 2+sp.real_root(6, 3)
    zero(sp.diff(m, z)-diff(ncoef))
    zero(m+ncoef.subs(z, branch)*diff(branch))
    zero(branch.subs(x, 2)-1)
    zero(potential.subs(z, branch)-potential.subs({x:2,z:1}))
    record(9, "One IVP by separation and exactness", "first-order", "separable", 1, ("2.2", "2.2"), "Mixed", 10, 4,
           "Solve by separation and again as an exact equation. Give the maximal open interval for the solution through the initial point."
           + display(r"(x-2)^2\,dx+(y+1)\,dy=0,\qquad y(2)=1"),
           [r"Integrate $(y+1)\,dy=-(x-2)^2\,dx$.", "Both mixed partial derivatives of the potential are zero."],
           math(eq(w, branch)) + " for " + math(r"x<" + latex(boundary)) + ".",
           ["Separate variables and integrate to get " + math(eq(potential, C)) + ".",
            "For exactness, $M_y=N_x=0$. Integrate $M$ in $x$ and $N$ in $y$, giving the same potential "
            + math(potential) + ".",
            "At $(2,1)$ the potential is $2$. Solve for $(y+1)^2$ and choose the positive square root to match $y(2)=1$.",
            "The square root is positive until " + math(eq(x, boundary)) + r". At that point $y=-1$ and $M\ne0$, making the slope equation impossible for a differentiable solution there."],
           "Differentiate the potential along the branch and confirm that $y(2)=1$.",
           "separable", ["Separate variables", "Compute partial derivatives"], tags=("separable", "exact", "initial-value"))

    separable = [
        ("Equilibrium omitted by division", -2*x, z**2, 0, 2, 1/(x*x+Q(1,2)), r"\mathbb R", [0]),
        ("A tangent branch with finite endpoints", 2, 1+z*z, 0, 0, sp.tan(2*x), r"(-\pi/4,\pi/4)", []),
        ("A bounded logistic solution", 2, z*(3-z), 0, 1, 3/(1+2*E(-6*x)), r"\mathbb R", [0, 3]),
        ("Logarithmic separation with a blow-up", 3/(x+1), z**2, 0, -1,
         -1/(1+3*sp.log(x+1)), r"(e^{-1/3}-1,\infty)", [0]),
        ("Square-root direction and the positive branch", -2*x, 2*sp.sqrt(z), 0, 4, (2-x*x)**2, r"(-\sqrt{2},\sqrt{2})", [0]),
    ]
    for j, (title, h, k, at, val, sol, domain, equilibria) in enumerate(separable, 10):
        h, k = map(sp.sympify, (h, k))
        left, right = sp.integrate(1/k,z), sp.integrate(h,x)
        if j == 12:
            # The IVP remains on 0<y<3, where the log ratio has a positive argument.
            left = sp.log(z/(3-z))/3
        assert sp.simplify(sp.diff(left,z) - 1/k) == 0
        cval = sp.simplify(left.subs(z,val)-right.subs(x,at))
        if j == 14:
            # The question restricts the solution to y>0 and the stated interval has 2-x²>0.
            k_on_branch = 2*(2-x*x)
            zero(k_on_branch**2-k.subs(z,sol)**2)
        else:
            k_on_branch = k.subs(z,sol)
        zero(diff(sol)-h*k_on_branch)
        zero(sol.subs(x,at)-val)
        for e in equilibria:
            zero(k.subs(z,e))
        equilibrium_step = ("Before dividing, test zeros of " + math(k) + ". This yields "
                            + ", ".join(math(eq(w,e)) for e in equilibria) + "."
                            if equilibria else "The factor " + math(k) + " is positive for every real $y$, so no equilibrium is lost.")
        restriction = " Keep the IVP branch in $y>0$." if j == 14 else ""
        branch_steps = {
            10: "Invert the relation $-1/y=-x^2-1/2$. The resulting denominator is positive on the real line.",
            11: r"On the inverse-tangent branch through zero, solve $\arctan y=2x$. The tangent poles bound the interval.",
            12: "Exponentiating the log ratio gives $y/(3-y)=e^{6x}/2$. Solving gives a positive denominator everywhere.",
            13: r"Invert $-1/y=3\ln(x+1)+1$. Both the logarithm and the denominator must be defined around the initial point.",
            14: r"The integral gives $\sqrt y=2-x^2$. Impose $2-x^2>0$ before squaring.",
        }
        record(j, title, "first-order", "separable", 1, ("2.2","2.2"), "Hard" if j in (12,14) else "Medium",
               8, 4, "Solve the IVP, report any real equilibria of the equation, and give the maximal interval for this branch."
               + restriction + display(math_eq_rhs(h*k) + r",\quad " + ivp_latex([val], at)),
               ["Find the zeros of the $y$-dependent factor before separating.",
                "On the nonconstant branch integrate $1/k(y)$ in $y$ and $h(x)$ in $x$."],
               math(eq(w,sol)) + real_interval(domain) + (" Equilibria: "
                + ", ".join(math(eq(w,e)) for e in equilibria) + "." if equilibria else " There are no equilibria."),
               [equilibrium_step, "Separate and integrate to obtain " + math(eq(left,right+C)) + ".",
                "Use the initial point to find " + math(eq(C,cval)) + ".",
                branch_steps[j], "The IVP branch is " + math(eq(w,sol)) + real_interval(domain)],
               "Check the derivative on the specified branch and substitute the initial point.",
               "separable", ["Elementary antiderivatives", "Intervals of definition"], tags=("separable", "equilibria", "initial-value"),check=rational_check(sol))

    exact = [
        ("Polynomial potential with a cubic term", x*z**2 + x**3 - 3*z, 1, 0, 1, "a neighborhood of $(0,1)$"),
        ("Exponential and sine potential", E(x)*z + S(z) + 3*x*x, 1, 0, 0, "a neighborhood of $(0,0)$"),
        ("Logarithmic potential on a half-plane", sp.log(x+2) + z/(x+2) + z*z, 1, 0, 1, "$x>-2$"),
        ("Trigonometric potential with an explicit initial value", z*K(2*x) + S(x) + x*z, 1, 0, 2, "a neighborhood of $(0,2)$"),
        ("An integrating factor depending on x", x*x*z + x + 3*z*z, E(-2*x), 0, 1, "a neighborhood of $(0,1)$"),
        ("An integrating factor depending on y", (1+z*z)*x + z + x*x, 1/(1+z*z), 1, 0, "a neighborhood of $(1,0)$"),
    ]
    for j, (title, F, mu, at, val, domain) in enumerate(exact, 15):
        mu = sp.sympify(mu)
        M, N = sp.simplify(diff(F)/mu), sp.simplify(sp.diff(F,z)/mu)
        exactness = sp.simplify(sp.diff(M,z)-diff(N))
        zero(sp.diff(mu*M,z)-diff(mu*N))
        zero(sp.diff(F,z)-mu*N)
        point = {x:at,z:val}
        cval = sp.simplify(F.subs(point))
        assert mu.subs(point) != 0 and N.subs(point) != 0
        piece = sp.integrate(sp.simplify(mu*M),x)
        gy = sp.simplify(mu*N-sp.diff(piece,z))
        term = sp.integrate(gy,z)
        zero(F-piece-term)
        question = ("Find a suitable integrating factor and solve the IVP implicitly." if mu != 1
                    else "Test the equation for exactness and solve the IVP implicitly.")
        prompts = ["Compare $M_y$ with $N_x$.",
                   "Integrate the exact form in $x$, keeping an unknown function of $y$."]
        steps = [math(eq(sp.Symbol("M_y"),sp.diff(M,z))) + " and " + math(eq(sp.Symbol("N_x"),diff(N))) + "."]
        if mu != 1:
            in_x = j == 19
            argument = x if in_x else z
            ratio = sp.simplify(exactness/N if in_x else -exactness/M)
            zero(diff(mu)/mu-ratio if in_x else sp.diff(mu,z)/mu-ratio)
            prompts[0] += (" Try $(M_y-N_x)/N$." if in_x else " Try $(N_x-M_y)/M$.")
            ratio_label = r"\frac{M_y-N_x}{N}" if in_x else r"\frac{N_x-M_y}{M}"
            steps.append("Use " + math(ratio_label + "=" + latex(ratio)) + " to obtain the factor "
                         + math(r"\mu(" + latex(argument) + ")=" + latex(mu))
                         + ". Multiply both coefficients by it. The mixed partials now agree.")
        else:
            zero(exactness)
            steps.append("The mixed partials agree. The form is exact on the stated region.")
        steps.extend([
            "Integrating the coefficient of $dx$ gives " + math(latex(piece)+r"+h(y)") + ".",
            "Compare its $y$-derivative with the coefficient of $dy$. This gives "
            + math(r"h'(y)=" + latex(gy)) + ", so take " + math(r"h(y)=" + latex(term)) + ".",
            "Evaluate at the initial point to obtain " + math(eq(C,cval)) + ". Since $N$ is nonzero there, the implicit equation defines a local graph.",
        ])
        record(j, title, "first-order", "exact", 1, ("2.6","2.4"), "Hard" if mu != 1 else "Medium", 8+j%4,
               4, question + " Work on " + domain + "." + display(
               r"\left(" + latex(M) + r"\right)\,dx+\left(" + latex(N) + r"\right)\,dy=0,\quad " + ivp_latex([val],at)),
               prompts, math(eq(F,cval)) + ".", steps,
               "Differentiate the potential; its differential must coincide with the exact form. Check the initial value.",
               "exact", ["Partial derivatives", "Implicit differentiation"], tags=("exact", "initial-value"))

    conceptual = [
        ("Classify a linear equation with trigonometric coefficients", "classification", ("1.3","1.1"),
         r"(x^2+1)y''+\sin(x)y'+2y=x^3",
         "Second-order linear nonhomogeneous ordinary differential equation.",
         ["The highest derivative is $y''$, so the order is two.",
          "Each occurrence of the unknown or its derivatives has degree one and the coefficients depend only on $x$.",
          "The forcing $x^3$ is not identically zero. The variables $x$ and $y(x)$ define one ordinary derivative variable."],
         "Compare directly with the general second-order linear form."),
        ("Classify an equation with a product of unknowns", "classification", ("1.3","1.1"),
         r"3y'''+xy'=y\,y' + e^x", "Third-order nonlinear ordinary differential equation.",
         ["The highest derivative is $y'''$, so the order is three.",
          r"Move $y\,y'$ to the left. It multiplies two unknown factors and cannot be a term in a linear operator.",
          "There is one independent variable, $x$, so the equation is ordinary."],
         "A coefficient of $y'$ that depends on $y$ fails the linear form."),
        ("Existence without uniqueness at a horizontal tangent", "uniqueness", ("2.4","1.2"),
         r"y'=3\sqrt[3]{y^2},\quad y(0)=0", "Existence holds, and uniqueness fails. For example, $y=0$ and $y=x^3$ both satisfy the IVP.",
         ["The real cube root of $y^2$ is continuous for every real $y$, which supplies the local existence hypothesis.",
          "The partial derivative with respect to $y$ is unbounded near zero. The standard sufficient uniqueness condition does not apply there.",
          r"Substitute $y=0$ and $y=x^3$. For the latter, $3\sqrt[3]{x^6}=3x^2$, which equals the derivative."],
         "Check both solution curves directly. A missing uniqueness hypothesis alone does not establish nonuniqueness."),
        ("Verify an explicit solution on its natural interval", "classification", ("1.2","1.1"),
         r"(x-4)y'+y=(x-4)e^x+e^x,\quad y=e^x",
         r"The candidate solves the equation on all of $\mathbb R$.",
         ["The derivative is $y'=e^x$.",
          "Substitution yields $(x-4)e^x+e^x$ on both sides.",
          "The original differential identity holds also at $x=4$ because both sides equal $e^4$. The same candidate is differentiable for every real $x$."],
         "Use the original equation when checking the point at which the leading coefficient vanishes."),
        ("Find the continuity interval around the initial time", "uniqueness", ("2.4","1.2"),
         r"(x^2-25)y'+\ln(x+1)y=\sqrt{7-x},\quad y(2)=-1",
         "The largest open interval containing $2$ on which the standard linear existence and uniqueness theorem applies is $(-1,5)$.",
         ["Normalize by dividing by $x^2-25$ on a region that avoids its zeros $-5$ and $5$.",
          r"The logarithm requires $x>-1$ and the forcing is continuous for $x\le 7$.",
          "Intersect the conditions and take the open component containing $2$. Both normalized coefficients are continuous on $(-1,5)$."],
         "Evaluate the normalized coefficients against the two nearest obstructions, $-1$ and $5$."),
    ]
    zero(diff(x**3) - 3*x*x)
    zero((x-4)*diff(E(x))+E(x)-(x-4)*E(x)-E(x))
    for j, (title, subtopic, sections, expression, answer, steps, verify) in enumerate(conceptual, 21):
        lead = {21:"Give the order and determine whether this ODE is linear.",
                22:"Give the order and determine whether this ODE is linear.",
                23:"Explain what the existence and uniqueness hypotheses imply, and decide whether the IVP is unique.",
                24:"Verify the proposed solution by substitution and find its largest open interval of validity.",
                25:"Find the largest open interval guaranteed by the linear first-order existence and uniqueness theorem."}[j]
        record(j, title, "first-order", subtopic, 1, sections, "Easy" if j in (21,22,24) else "Hard",
               5+j%3, 3, lead+display(expression), ["Identify which term or theorem assumption controls the result."],
               answer, steps, verify, "theory", ["Ordinary derivatives", "Continuity"],
               evidence="symbolic" if j == 24 else "manual")


def math_eq_rhs(expr):
    return "y'=" + latex(expr)


def variable_ode(a, p, q, g=0):
    return equation_latex([(2,a),(1,a*p),(0,a*q)],g)



def wronskian(functions):
    return sp.simplify(sp.wronskian(functions, x))


def theory():
    # Build genuine variable-coefficient equations from a known solution and
    # a nonzero Wronskian, then solve independently using reduction of order.
    reductions = [
        ("Reduce order and handle a logarithm of x", x**2, 1/x, r"(0,\infty)", x*x),
        ("A rational known solution on the full line", 1/(1+x*x), 1+x*x, r"\mathbb R", 1+x*x),
        ("A logarithmic known solution on a positive interval", sp.log(x), 1/(x*sp.log(x)**2), r"(1,\infty)", 1),
        ("Reduction with a shifted exponential", E(-2*x), x*x+1, r"\mathbb R", 1),
        ("Trigonometric reduction on a zero-free interval", K(2*x), 1/K(2*x)**2, r"(-\pi/4,\pi/4)", 1),
        ("Reduction with an arctangent primitive", (1+x*x)**2, 1/(1+x*x), r"\mathbb R", 1+x*x),
        ("A reciprocal-square reduction near a singularity", x-3, 1/(x-3)**2, r"(3,\infty)", 1),
        ("Reduction with a cube-root factor", (x+1)**Q(1,3), (x+1)**Q(-2,3), r"(-1,\infty)", x+1),
    ]
    for j, (title,y1,jac,domain,lead) in enumerate(reductions,26):
        W = sp.simplify(y1*y1*jac)
        p = sp.simplify(-diff(W)/W)
        q = sp.simplify(-(diff(y1,2)+p*diff(y1))/y1)
        v = sp.integrate(jac,x)
        y2 = sp.expand(y1*v)
        zero(diff(y1,2)+p*diff(y1)+q*y1)
        zero(diff(y2,2)+p*diff(y2)+q*y2)
        zero(wronskian([y1,y2])-W)
        assert W != 0 and sp.simplify(jac) != 0
        record(j, title, "theory", "reduction", 1, ("3.4","4.2"), "Mixed" if j in (26,28) else "Hard",
               11+j%4, 4,
               "Use reduction of order to find a second solution. Calculate the Wronskian and explain why the pair is fundamental."
               + display(variable_ode(lead,p,q) + r",\quad y_1=" + latex(y1) + r",\quad x\in " + domain),
               [r"Set $y_2=v y_1$ and cancel terms involving $v$ itself.", r"Use $W=y_1^2v'$ to check independence."],
               math(r"y_2=" + latex(y2) + r",\quad W=" + latex(W)) + real_interval(domain),
               ["Divide by the leading coefficient on " + math(domain) + ". The normalized coefficient of $y'$ is "
                + math(p) + ".",
                "For $y_2=v y_1$, the homogeneous equation reduces to "
                + math(r"v''+\left(" + latex(sp.simplify(2*diff(y1)/y1+p)) + r"\right)v'=0")
                + ". The terms involving $v$ cancel because $y_1$ solves the equation.",
                "Solving the first-order equation for $v'$ yields "
                + math(r"v'=" + latex(jac)) + " up to a constant factor chosen to be one.",
                "Integrate to obtain " + math(r"v=" + latex(v)) + " and hence " + math(r"y_2=" + latex(y2))
                + ". A constant added to $v$ would give only a multiple of $y_1$.",
                "The determinant $y_1y_2'-y_1'y_2=y_1^2v'$ is " + math(W) + ", nonzero on " + math(domain)
                + ". The solutions form a fundamental set."],
               "Substitute both functions into the homogeneous equation and check the Wronskian.",
               "reduction", ["Product rule", "First-order integrating factors", "2×2 determinants"],
               tags=("reduction","wronskian","fundamental"))

    abel = [
        ("Transport a Wronskian across a polynomial interval", 2*x, x*x-2, 0, 3, 1, r"\mathbb R"),
        ("Keep the Wronskian sign on a logarithmic interval", -3/(x+2), 1/(x+2), 0, -5, 2, r"(-2,\infty)"),
        ("Wronskian with a positive quadratic coefficient", 4*x/(1+x*x), x-1, 1, Q(3,2), 2, r"\mathbb R"),
        ("Abel's theorem with an exponential primitive", E(x), K(x), 0, 2, 1, r"\mathbb R"),
        ("Detect dependence without finding basis functions", -2*S(x), 4, 0, 0, P, r"\mathbb R"),
    ]
    for j, (title,p,q,at,val,at2,domain) in enumerate(abel,34):
        p,q = map(sp.sympify,(p,q))
        antideriv = sp.integrate(p,x)
        W = sp.factor(val*E(antideriv.subs(x,at)-antideriv))
        zero(diff(W)+p*W)
        zero(W.subs(x,at)-val)
        target = sp.simplify(W.subs(x,at2))
        dependence = "linearly independent" if val != 0 else "linearly dependent"
        record(j, title, "theory", "abel", 1, ("3.2","4.1.2"), "Medium" if j != 38 else "Hard",
               8+j%4, 4, "Suppose $y_1,y_2$ both solve the homogeneous equation on the indicated interval."
               " Given the Wronskian at one point, compute it at the second point and decide whether the pair is independent."
               + display(variable_ode(1,p,q) + r",\quad x\in " + domain
                         + r",\quad W(" + latex(at) + ")=" + latex(val)
                         + r",\quad x_{\mathrm{target}}=" + latex(at2)),
               [r"For $y''+p(x)y'+q(x)y=0$, Abel's identity gives $W'=-pW$.",
                "Check whether the initial Wronskian is zero before using logarithms."],
               math(r"W(" + latex(at2) + ")=" + latex(target)) + f". The pair is {dependence}.",
               ["The equation is in normal form and its coefficients are continuous on " + math(domain) + ".",
                r"Solve $W'=-pW$ to get $W(x)=W(x_0)e^{-\int_{x_0}^x p(s)\,ds}$. This formula includes the zero solution.",
                "An antiderivative of " + math(p) + " is " + math(antideriv) + ". With the given value, "
                + math(r"W(x)=" + latex(W)) + ".",
                "Substitute " + math(eq(x,at2)) + " to get " + math(target) + ". The Wronskian criterion for two solutions of this equation makes the pair "
                + dependence + " throughout " + math(domain) + "."],
               "Differentiate the predicted Wronskian to check $W'=-pW$ and evaluate at the known point.",
               "theory", ["Normal form", "Integrating factors"], tags=("abel","wronskian","fundamental"),
               check=target if target.is_Rational else None,check_prompt="Enter the Wronskian at the target point")

    # This determinant tests explicit functions, including a truly dependent set.
    fundamental = [
        ("Test a rotated pair of oscillator solutions", [K(3*x)+S(3*x),2*K(3*x)-S(3*x)], r*r+9, 1),
        ("Find a dependence hidden by exponentials", [3*E(-x),-2*E(-x)], (r+1)*(r-4), 1),
        ("Test three mixtures against a third-order operator", [1+E(2*x),1-E(2*x),E(-3*x)], r*(r-2)*(r+3), 2),
    ]
    for j, (title, funcs, poly, term) in enumerate(fundamental,39):
        determinant = wronskian(funcs)
        for fn in funcs:
            zero(operator(poly,fn))
        W0 = determinant.subs(x,0)
        status = "fundamental" if W0 else "linearly dependent"
        j_step = ("A nonzero determinant at $0$ proves independence. The number of functions equals the order of the equation, so the set is fundamental."
                  if W0 else "In fact $y_2=-2y_1/3$. The pair has rank one, so it cannot be a basis.")
        check = determinant if determinant.is_polynomial(x) else None
        record(j, title, "theory", "fundamental" if term==1 else "higher-theory", term,
               ("3.2","4.1.2") if term==1 else ("4.1","4.1.2"), "Medium", 9, 4,
               "Verify that each function is a solution. Compute the Wronskian and decide whether the functions form a fundamental set on $\\mathbb R$."
               + display(ode_latex(poly) + r",\qquad " + r",\quad ".join(f"y_{i}=" + latex(v) for i,v in enumerate(funcs,1))),
               ["Apply the differential operator to one function at a time.",
                "Put functions in columns and consecutive derivative orders in rows."],
               "All the functions solve the equation. The Wronskian is " + math(determinant) + f", so the set is {status}.",
               ["Apply " + math(latex(poly.subs(r,sp.Symbol("D")))) + " to the listed candidates. Each residual is zero.",
                "The Wronskian matrix is " + math(sp.Matrix([[diff(fn,k) for fn in funcs] for k in range(len(funcs))])) + ".",
                "Its determinant is " + math(determinant) + ", giving " + math(r"W(0)=" + latex(W0)) + ".",
                j_step],
               "Substitute every function, then compute the determinant with columns in the given order.",
               "theory", ["Differentiate products", "Calculate determinants"], tags=("fundamental","wronskian"),
               check=check,check_prompt="Enter the Wronskian W(x)")

    # Recover a particular solution by cancellation and explain the affine solution set.
    poly = (r-3)*(r+1)
    first = x*x + E(3*x)
    second = x*x - 2*E(-x)
    g = sp.expand(operator(poly,first))
    zero(operator(poly,second) - g)
    zero(operator(poly,first-second))
    zero(operator(poly,2*first-second) - g)
    record(42, "Cancel the forcing term using superposition", "theory", "fundamental", 1,
           ("3.2","4.1.3"), "Medium", 8, 4,
           "The following functions both solve the nonhomogeneous equation. Identify all real $a,b$ for which $a y_1+b y_2$ solves the same equation, and all for which it solves the homogeneous equation."
           + display(ode_latex(poly,g) + r",\quad y_1=" + latex(first) + r",\quad y_2=" + latex(second)),
           ["Apply linearity of the operator to both terms.", "The forcing is a nonzero function."],
           "The same nonhomogeneous equation requires $a+b=1$. The homogeneous equation requires $a+b=0$.",
           ["Write the equation as $L[y]=g$ with $g$ not identically zero.",
            "Linearity gives $L[a y_1+b y_2]=aL[y_1]+bL[y_2]=(a+b)g$.",
            "To produce $g$, the multiplier must be one, and that multiplier is sufficient.",
            "To produce zero, the multiplier must be zero. For example, $y_1-y_2$ solves the homogeneous equation."],
           "Apply $L$ to the combinations $2y_1-y_2$ and $y_1-y_2$ to check the two cases.",
           "theory", ["Linear operators", "Elementary differentiation"], evidence="manual")

    reasoning = [
        ("Largest interval for a third-order IVP", "higher-theory", 2, ("4.1","4.1.1"),
         r"(x^2-4)y'''+(x-1)y''+\frac{y'}{x+4}+\ln(x+3)y=x^2",
         "The theorem guarantees a unique solution on $(-2,2)$ for any prescribed real $y(0),y'(0),y''(0)$.",
         ["Put the equation in normal form by dividing by $x^2-4$.",
          "The normalized coefficients require $x\\ne-4$, $x>-3$ and $x\\ne\\pm2$. The forcing must also be continuous after division.",
          "The connected component containing zero is $(-2,2)$. The third-order theorem requires three values at the same initial point.",
          "No extension across either leading-coefficient zero follows from the theorem."]),
        ("A zero Wronskian at one point can mislead", "wronskian", 1, ("3.2","4.1.2"),
         r"f(x)=x^2,\qquad g(x)=x^3,\qquad -1<x<1",
         "The functions are independent but $W(0)=0$. They cannot both solve the same normal-form homogeneous second-order equation with continuous coefficients on $(-1,1)$.",
         ["Compute $W=x^2(3x^2)-2x(x^3)=x^4$.",
          "Since the determinant is nonzero at $x=1/2$, independence follows. Its value at zero is zero.",
          "If both functions solved such an equation, Abel's identity with $W(0)=0$ would make $W$ identically zero on the interval.",
          "That contradicts the value at $1/2$. The hypothesis that both functions solve the same regular homogeneous equation matters."]),
        ("Uniqueness forces a solution with zero initial data", "higher-theory", 2, ("4.1","4.1.1"),
         r"y^{(4)}+\frac{2}{1+x^2}y''-e^{-x}y'+xy=0,\qquad y(0)=y'(0)=y''(0)=y'''(0)=0",
         "The unique solution is $y=0$ on $\\mathbb R$.",
         ["The leading coefficient is one. Every normalized coefficient is continuous for all real $x$.",
          "The zero function obeys the homogeneous equation and all four initial data.",
          "Existence and uniqueness for the fourth-order IVP imply that every solution on this interval with those data agrees with the zero function.",
          "An additional nonzero solution would have the same initial vector and contradict uniqueness."]),
    ]
    for j,(title,subtopic,term,sections,formula,answer,steps) in enumerate(reasoning,43):
        question = {43:"For arbitrary first three initial data at $0$, find the largest interval guaranteed by the existence and uniqueness theorem.",
                    44:"Compute the Wronskian. Decide whether the functions are independent and whether they could both solve the same regular second-order homogeneous equation on the interval.",
                    45:"Give the solution with a justification that avoids solving a characteristic equation."}[j]
        record(j,title,"theory",subtopic,term,sections,"Hard" if j<45 else "Medium",8,4,question+display(formula),
               ["Identify the coefficient continuity or shared-equation hypothesis needed for the theorem."],
               answer,steps,"Check the hypotheses on the entire stated interval before applying the theorem.",
               "theory",["Normal form","Existence and uniqueness for linear equations"],evidence="manual")


def spectrum(real, complex_pairs):
    factors, basis, root_lines = [], [], []
    for tau, multiplicity in real:
        factors.append((r-tau)**multiplicity)
        basis.extend(x**k * E(tau*x) for k in range(multiplicity))
        root_lines.append(f"{latex(tau)}\\text{{ with multiplicity }}{multiplicity}")
    for alpha, beta, multiplicity in complex_pairs:
        factors.append(((r-alpha)**2+beta*beta)**multiplicity)
        basis.extend(x**k * E(alpha*x)*fn(beta*x)
                     for k in range(multiplicity) for fn in (K,S))
        complex_root = latex(alpha) + r"\pm " + (latex(beta) if beta!=1 else "") + "i" if alpha else (
            r"\pm " + (latex(beta) if beta!=1 else "") + "i")
        root_lines.append(complex_root + f"\\text{{ with multiplicity }}{multiplicity}")
    return sp.prod(factors), basis, r";\quad ".join(root_lines)


def combine(basis, yp=0, values=None, at=0):
    constants = list(sp.symbols(f"C1:{len(basis)+1}"))
    general = sp.Add(yp, *[c*f for c,f in zip(constants,basis)])
    if values is None:
        return general, general, []
    matrix = sp.Matrix([[diff(fn,k).subs(x,at) for fn in basis] for k in range(len(basis))])
    assert matrix.det() != 0
    residual = sp.Matrix([v-diff(yp,k).subs(x,at) for k,v in enumerate(values)])
    coeff = matrix.inv()*residual
    final = sp.Add(yp, *[c*f for c,f in zip(coeff,basis)])
    for k,v in enumerate(values):
        zero(diff(final,k).subs(x,at)-v)
    equations = r",\quad ".join(latex(eq(term,rhs)) for term,rhs in zip(matrix*sp.Matrix(constants),residual))
    result = r",\quad ".join(latex(eq(a,sp.simplify(b))) for a,b in zip(constants,coeff))
    return general, final, [
        "Substitute the initial values. The constants satisfy " + math(equations) + ".",
        "Solving this system gives " + math(result) + ". Insert these constants into " + math(eq(w,general)) + ".",
    ]


def verify_constant(poly, basis, yp=0, g=0):
    n = sp.degree(poly,r)
    assert len(basis) == n
    assert sp.Matrix([[diff(b,k).subs(x,0) for b in basis] for k in range(n)]).det() != 0
    for f in basis:
        zero(operator(poly,f))
    zero(operator(poly,yp)-g)


def homogeneous():
    # Data specify characteristic structure separately from the coefficients the student sees.
    cases = [
        ("Distinct real roots with a constant mode", [(0,1),(5,1)], [], 1, None),
        ("Distinct rational roots from nonmonic coefficients", [(Q(-3,2),1),(Q(2,3),1)], [], 6, [2,Q(4,3)]),
        ("Irrational roots with opposite growth directions", [(1-sp.sqrt(6),1),(1+sp.sqrt(6),1)], [], 1, None),
        ("Real roots and two initial measurements", [(-5,1),(3,1)], [], 2, [1,-2]),
        ("An oscillation with rational damping", [], [(Q(-1,2),Q(3,2),1)], 2, [2,Q(1,2)]),
        ("Pure imaginary roots and a shifted phase", [], [(0,5,1)], 1, [1,-5]),
        ("Complex roots with irrational frequency", [], [(2,sp.sqrt(7),1)], 1, None),
        ("A double negative root", [(-4,2)], [], 1, [2,-5]),
        ("A double fractional root", [(Q(5,3),2)], [], 9, [1,Q(2,3)]),
        ("Root zero with multiplicity two", [(0,2)], [], 7, [-1,3]),
        ("Repeated complex roots and four initial values", [], [(1,2,2)], 1, [1,0,2,-3]),
        ("A cubic with a repeated negative root", [(-2,2),(5,1)], [], 1, None),
        ("A third-order rotation with a growing mode", [(4,1)], [(-1,3,1)], 1, [2,0,4]),
        ("A fourth-order equation with a triple zero root", [(0,3),(-2,1)], [], 1, [1,0,2,-4]),
        ("A fifth-order repeated conjugate pair plus a real root", [(-1,1)], [(-2,2,2)], 1, None),
        ("Two different pure frequencies", [], [(0,2,1),(0,5,1)], 1, [1,0,-4,5]),
        ("Fifth order with two repeated real roots", [(0,1),(-5,2),(2,2)], [], 1, None),
        ("A triple rational root", [(Q(-2,3),3)], [], 27, [1,0,1]),
        ("Real exponentials mixed with undamped oscillation", [(3,1),(-3,1)], [(0,4,1)], 1, None),
        ("A fourth-order biquadratic with opposing root types", [(sp.sqrt(2),1),(-sp.sqrt(2),1)], [(0,3,1)], 1, [0,1,0,-1]),
        ("Fifth order with a repeated zero and conjugate pair", [(0,2),(2,1)], [(1,3,1)], 1, None),
        ("A repeated conjugate pair with rational real part", [], [(Q(-1,2),Q(3,2),2)], 4, None),
        ("Two distinct oscillations and an initial displacement", [], [(1,2,1),(-2,1,1)], 1, [0,1,-3,2]),
        ("An even sixth-order equation with a triple oscillatory mode", [], [(0,3,3)], 1, None),
        ("A sixth-order combination of five basic growth scales", [(-3,2),(-1,1),(0,1)], [(1,2,1)], 1, [1,2,0,-1,4,-2]),
    ]
    for j,(title,real,pairs,leading,values) in enumerate(cases,46):
        poly,basis,roots = spectrum(real,pairs)
        poly *= leading
        n = sp.degree(poly,r)
        verify_constant(poly,basis)
        assert sp.Poly(poly,r).degree() == len(basis)
        general,answer,conditions = combine(basis,values=values)
        subtopic = ("higher-homogeneous" if n>2 else "complex-roots" if pairs else
                    "repeated-roots" if real[0][1]>1 else "real-roots")
        section = {"higher-homogeneous":"4.2","complex-roots":"3.3","repeated-roots":"3.4","real-roots":"3.1"}[subtopic]
        tags = [subtopic]
        if any(mult>1 for _,mult in real) or any(mult>1 for _,_,mult in pairs):
            tags.append("repeated-roots")
        if pairs:
            tags.append("complex-roots")
        if values:
            tags.append("initial-value")
        tags = list(dict.fromkeys(tags))
        question = ("Solve the IVP." if values else "Find the real general solution.") + display(
            ode_latex(poly) + (r",\qquad " + ivp_latex(values,0) if values else ""))
        record(j,title,"homogeneous",subtopic,1 if n==2 else 2,(section,"4.3"),
               "Mixed" if n>=4 and (pairs or values) else "Hard" if n>=3 else "Easy" if j in (46,55) else "Medium",
               6+2*n+int(bool(values)),4,question,
               ["Replace each derivative of order $k$ by the power $r^k$.",
                r"A root of multiplicity $m$ requires factors $1,x,\ldots,x^{m-1}$. Convert any conjugate exponentials to sine and cosine."],
               math(eq(w,answer)) + " for all real $x$.",
               ["The exponential trial gives the characteristic equation " + math(eq(sp.expand(poly),0)) + ".",
                "Factor it as " + math(eq(sp.factor(poly),0)) + " with roots " + math(roots) + ".",
                "The real independent modes are " + ", ".join(math(f) for f in basis) + ".",
                "The general solution is " + math(eq(w,general)) + "."] + conditions,
               "Substitute each independent mode into the original equation."
               + (" Differentiate the final combination and check all the initial values at zero." if values else
                  " Check that the number of independent modes equals the order."),
               "homogeneous",["Polynomial factorization","Exponential derivatives"],tags=tags,
               check=rational_check(answer) if values else None)


def forcing(alpha,beta,cos_amp,sin_amp=0):
    cos_amp = sp.sympify(cos_amp)
    sin_amp = sp.sympify(sin_amp)
    result = E(alpha*x)*(cos_amp*K(beta*x)+sin_amp*S(beta*x)) if beta else E(alpha*x)*cos_amp
    return result


def coefficient_match(operator_poly, alpha, beta, c_amp, s_amp):
    harmonic = alpha+I*beta
    amplitude = c_amp-I*s_amp
    shifted = sp.Poly(operator_poly.subs(r,r+harmonic).expand(),r)
    multiplicity = min(order for (order,),coef in shifted.terms() if coef != 0)
    degree = max(term[0] for term in sp.Poly(amplitude,x).monoms())
    cosine = sp.symbols(f"a_0:{degree+1}",real=True)
    sine = sp.symbols(f"b_0:{degree+1}",real=True) if beta else ()
    symbols = (*cosine,*sine)
    c_trial = x**multiplicity * sum(c*x**k for k,c in enumerate(cosine))
    s_trial = x**multiplicity * sum(c*x**k for k,c in enumerate(sine))
    translated = sp.Poly(operator(shifted.as_expr(),c_trial-I*s_trial).expand(),x)
    target = sp.Poly(amplitude,x)
    equations = []
    for power in range(degree,-1,-1):
        term, goal = translated.nth(power),target.nth(power)
        equations.append((sp.re(term),sp.re(goal)))
        if beta:
            equations.append((-sp.im(term),-sp.im(goal)))
    equations = [(a,b) for a,b in equations if a != 0 or b != 0]
    matrix,rhs = sp.linear_eq_to_matrix([a-b for a,b in equations],symbols)
    assert matrix.det() != 0
    coefficients = matrix.inv()*rhs
    subs = dict(zip(symbols,coefficients))
    trial = forcing(alpha,beta,c_trial,s_trial)
    yp = forcing(alpha,beta,sp.expand(c_trial.subs(subs)),sp.expand(sp.sympify(s_trial).subs(subs)))
    equation_text = r",\quad ".join(latex(eq(a,b)) for a,b in equations)
    annihilator = (((r-alpha)**2+beta**2) if beta else (r-alpha))**(degree+1)
    return multiplicity,trial,yp,equation_text,annihilator


def coefficients():
    # Forcing entries isolate each exponential/trigonometric family and its polynomial envelopes.
    cases = [
        ("Annihilator of a resonant polynomial times an exponential", [(-2,1),(3,1)], [], [(3,0,2*x-1,0)], None),
        ("Annihilation with a resonant shifted oscillation", [], [(-1,2,1)], [(-1,2,3,2)], None),
        ("Annihilators for a polynomial and an overlapping exponential", [(0,1),(2,2)], [], [(0,0,x*x-2,0),(2,0,3,0)], None),
        ("Repeated complex resonance with a constant input", [], [(1,1,2)], [(1,1,0,4),(0,0,3,0)], None),
        ("Find the extra modes for frequency and polynomial forcing", [(0,2),(4,1)], [(0,2,1)], [(0,2,5,-2),(0,0,2*x+7,0)], None),
        ("Constant input with distinct nonzero roots", [(-2,1),(-3,1)], [], [(0,0,-7,0)], None),
        ("Linear input with a vanishing first-derivative term", [(-4,1),(4,1)], [], [(0,0,5*x+2,0)], None),
        ("A cubic input with a repeated stable mode", [(-1,2)], [], [(0,0,2*x**3-x+5,0)], None),
        ("Exponential input away from resonance", [(3,1),(5,1)], [], [(1,0,-4,0)], [0,2]),
        ("Oscillation away from the natural frequency", [], [(0,4,1)], [(0,1,4,-3)], None),
        ("Single resonance in constant forcing", [(0,1),(-3,1)], [], [(0,0,12,0)], [0,1]),
        ("Annihilate a quadratic input with a double zero mode", [(0,2)], [], [(0,0,3*x*x-x-2,0)], None),
        ("A polynomial envelope on a nonresonant exponential", [(0,1),(3,1)], [], [(-2,0,3*x*x+2,0)], None),
        ("Exponential forcing at a double root", [(2,2)], [], [(2,0,4*x+3,0)], [2,1]),
        ("Frequency coincidence and both forcing phases", [], [(0,3,1)], [(0,3,2,5)], None),
        ("A decaying oscillation away from resonance", [], [(2,2,1)], [(-1,5,2,0)], None),
        ("Two exponentials with different resonance orders", [(-2,1),(1,1)], [], [(-2,0,6,0),(3,0,-4,0)], None),
        ("Two oscillatory frequencies in one second-order IVP", [], [(0,2,1)], [(0,2,3,0),(0,5,0,-4)], [1,-1]),
        ("A polynomial envelope on a sine wave", [(-2,1),(5,1)], [], [(0,3,0,2*x-1)], None),
        ("Annihilate a damped sine with a linear envelope", [], [(-2,1,1)], [(-2,1,0,x+2)], None),
        ("A fixed input and a decaying signal", [(1,2)], [], [(0,0,2,0),(-3,2,3,-1)], None),
        ("Quadratic forcing and a growing cosine envelope", [(2,1),(-1,1)], [], [(0,0,2*x*x+1,0),(1,2,x+1,0)], None),
        ("Resonant and nonresonant exponentials with initial data", [(-1,1),(4,1)], [], [(-1,0,x-2,0),(1,0,3,0)], [1,2]),
        ("A cubic operator with no resonant input", [(-2,1),(1,1),(3,1)], [], [(0,0,x*x+1,0)], None),
        ("Annihilate a polynomial with a triple zero root", [(0,3),(-1,1)], [], [(0,0,12*x+5,0)], None),
        ("One resonant exponential and one undamped sine", [(2,1),(-3,2)], [], [(2,0,6,0),(0,2,0,1)], None),
        ("Separate a resonant damped mode and a constant", [(-1,1)], [(1,2,1)], [(1,2,0,5),(0,0,2,0)], None),
        ("A third-order IVP driven by a repeated exponential", [(0,1),(-2,2)], [], [(-2,0,8,0)], [1,0,3]),
        ("Annihilate two frequencies with one overlap", [], [(0,1,1),(0,4,1)], [(0,1,6,0),(0,3,2,1)], None),
        ("A fourth-order repeated sine mode with polynomial envelope", [], [(0,2,2)], [(0,2,0,3*x)], None),
        ("Superpose two resonant signals with different envelopes", [(0,1),(1,2),(-2,1)], [], [(1,0,x*x+2,0),(0,0,2*x,0)], None),
        ("Annihilate a resonant exponential and a resonant frequency", [(3,2)], [(0,2,1)], [(3,0,4,0),(0,2,2*x,0)], None),
        ("A fifth-order IVP with a repeating conjugate pair", [(0,1)], [(-1,2,2)], [(-1,2,3,0)], [1,0,0,-1,1]),
        ("Annihilators from both phases and a growing polynomial", [(1,1),(-1,1)], [(2,1,1)], [(2,1,2*x+1,x), (1,0,x**2-1,0)], None),
        ("A sixth-order mixed forcing with three root families", [(0,2),(-1,2)], [(0,2,1)], [(0,0,1,0),(-1,0,4*x,0),(1,2,3,1)], None),
    ]
    annihilator_ids = {71,72,73,74,75,82,90,95,99,102,104}
    for j,(title,real,pairs,terms,values) in enumerate(cases,71):
        poly,basis,roots = spectrum(real,pairs)
        order = sp.degree(poly,r)
        use_annihilator = j in annihilator_ids
        component_steps, annihilators, parts = [], [], []
        resonance = False
        for alpha,beta,ca,sa in terms:
            source = forcing(alpha,beta,ca,sa)
            multiplicity,trial,part,equations,annihilator = coefficient_match(poly,alpha,beta,ca,sa)
            resonance = resonance or multiplicity > 0
            zero(operator(poly,part)-source)
            zero(operator(annihilator,source))
            annihilators.append(annihilator)
            parts.append(part)
            component_steps.extend([
                "For " + math(source) + ", use the full polynomial"
                + (" cosine and sine envelopes" if beta else " envelope") + ". Its characteristic-root multiplicity is "
                + math(multiplicity) + ". The corresponding trial is " + math(trial) + ".",
                "Apply the operator, cancel the shared exponential factor and match like powers"
                + (" separately in each phase" if beta else "") + ". The coefficient equations are "
                + math(equations) + ". The resulting contribution is " + math(part) + ".",
            ])
        g = sum(forcing(*term) for term in terms)
        yp = sum(parts)
        verify_constant(poly,basis,yp,g)
        general,answer,conditions = combine(basis,yp,values=values)
        subtopic = ("annihilator" if use_annihilator else "higher-undetermined" if order>2 else
                    "resonance" if resonance else "undetermined")
        if use_annihilator:
            annihilator = sp.lcm_list(annihilators,r)
            zero(operator(annihilator,g))
            operator_text = latex(sp.factor(annihilator).subs(r,sp.Symbol("D")))
            annihilator_step = (
                "Each forcing component has its own annihilator. Their least common multiple is "
                + math(r"A(D)=" + operator_text)
                + ". Applying it gives " + math(r"A(D)L(D)y=0")
                + ". Use the extra modes of this enlarged operator for the trials."
            )
            question = "Find an annihilator for the forcing, use its extra modes to choose the trial, and solve."
        else:
            question = "Solve by undetermined coefficients. Identify any resonance."
        if values:
            question += " Apply the given initial conditions."
        line = "Factor the characteristic polynomial as " + math(sp.factor(poly)) + ". The roots are " + math(roots) + "."
        tags = [subtopic,"undetermined"]
        if resonance:
            tags.append("resonance")
        if len(terms)>1:
            tags.append("superposition")
        if values:
            tags.append("initial-value")
        record(j,title,"coefficients",subtopic,2 if order>2 or use_annihilator else 1,
               ("4.3" if order>2 else "3.5","4.5" if use_annihilator else "4.4"),
               "Mixed" if len(terms)>1 and (order>2 or resonance) else "Hard" if order>2 or resonance else
               "Easy" if j in (76,77) else "Medium",
               8+2*len(terms)+int(order)+int(bool(values)),5,
               question + display(ode_latex(poly,g) + (r",\qquad " + ivp_latex(values,0) if values else "")),
               [r"Match forcing families to roots of the characteristic polynomial. Multiply the entire trial for a family by $x^s$ when its root has multiplicity $s$.",
                "For a sine or cosine term include both phases in the same trial. For different forcing families solve one coefficient system per family."],
               ("Annihilator: " + math(operator_text) + ". " if use_annihilator else "") + math(eq(w,answer)) + ".",
               [line] + ([annihilator_step] if use_annihilator else []) + component_steps + [
                   "Add the particular contributions and all homogeneous modes to get " + math(eq(w,general)) + "."
               ] + conditions,
               "Apply the original differential operator to the particular part and recover the forcing exactly. Apply it to the homogeneous part and get zero."
               + (" Confirm that the annihilator gives zero on the forcing." if use_annihilator else "")
               + (" Check every initial value." if values else ""),
               "coefficients",["Characteristic polynomials","Solve linear coefficient equations"],
               tags=list(dict.fromkeys(tags)))


def quadrature(integrand, at):
    dummy = sp.Symbol("s", real=True)
    return sp.Integral(integrand.subs(x,dummy),(dummy,at,x))


def variation_second():
    # Taking g/W as the input produces varied exact exercises with elementary parameter integrals.
    cases = [
        ("Integrate a logarithmic forcing twice through the parameter system", 1,x,sp.log(x),1,r"(0,\infty)",
         Q(1,4)*x*x-Q(1,2)*x*x*sp.log(x), x*sp.log(x)-x, None),
        ("Tangent forcing and a logarithm from the first parameter", K(x),S(x),sp.tan(x),1,r"(-\pi/2,\pi/2)",
         S(x)-sp.log((1+S(x))/K(x)), -K(x), None),
        ("Recover the standard form on a positive interval", x,x**2,x**-2,x**2,r"(0,\infty)",
         -x,sp.log(x),None),
        ("Repeated scalar root and shifted logarithmic forcing", E(2*x),x*E(2*x),E(-2*x)/(x+2),1,r"(-2,\infty)",
         -x+2*sp.log(x+2),sp.log(x+2),[1,-2]),
        ("Variable coefficients and a squared logarithm in the parameters", x*x,x**3,x**-4*sp.log(x),x*x,r"(0,\infty)",
         -sp.log(x)**2/2,-(sp.log(x)+1)/x,None),
        ("Oscillator with secant-squared input", K(2*x),S(2*x),1/K(2*x)**2,1,r"(-\pi/4,\pi/4)",
         -1/(2*K(2*x)),sp.log((1+S(2*x))/K(2*x))/2,None),
        ("Two parameter integrals with a reciprocal exponential denominator", 1,E(-x),E(x)/(1+E(x)),1,r"\mathbb R",
         -x+sp.log(1+E(x)),sp.log(1+E(x)),None),
        ("A variable-coefficient equation with an arctangent basis", 1,sp.atan(x),1/(1+x*x),1+x*x,r"\mathbb R",
         -sp.atan(x)**2/2,sp.atan(x),None),
        ("Reciprocal modes on a shifted positive interval", x+3,1/(x+3),1/(x+3),x+3,r"(-3,\infty)",
         1/(x+3),x,None),
        ("A logarithmic homogeneous basis driven by another logarithm", 1,sp.log(x),sp.log(x)/x,1,r"(0,\infty)",
         -sp.log(x)**3/3,sp.log(x)**2/2,None),
        ("Track the Wronskian sign when the sine column comes first", S(x),K(x),1/S(x)**2,1,r"(0,\pi)",
         1/S(x),sp.log(sp.tan(x/2)),None),
        ("A rational Wronskian and two rational quadratures", 1+x*x,x/(1+x*x),(1+x*x)/(x*x+4),1,r"(-1/2,1/2)",
         -sp.log(x*x+4)/2,x**3/3-2*x+Q(9,2)*sp.atan(x/2),None),
        ("Hyperbolic basis with a constant forcing term", 1,sp.sinh(x),1/sp.cosh(x),1,r"\mathbb R",
         -sp.log(sp.cosh(x)),2*sp.atan(E(x)),None),
        ("Nonmonic oscillatory IVP with variable leading coefficient", E(x)*K(x),E(x)*S(x),E(-x)*(1+K(x)),x*x+2,r"\mathbb R",
         K(x)+K(2*x)/4,S(x)+x/2+S(2*x)/4,[2,-1]),
    ]
    for j,(title,y1,y2,h,lead,domain,u1,u2,values) in enumerate(cases,106):
        W = wronskian([y1,y2])
        p = sp.simplify(-diff(W)/W)
        q = sp.simplify((diff(y1)*diff(y2,2)-diff(y1,2)*diff(y2))/W)
        g = sp.simplify(W*h)
        d1,d2 = sp.trigsimp(-y2*g/W),sp.trigsimp(y1*g/W)
        zero(sp.trigsimp(diff(u1)-d1,method="fu"))
        zero(sp.trigsimp(diff(u2)-d2,method="fu"))
        yp = sp.expand(u1*y1+u2*y2)
        for f in (y1,y2):
            zero(diff(f,2)+p*diff(f)+q*f)
        zero(sp.trigsimp(diff(yp,2)+p*diff(yp)+q*yp-g,method="fu"))
        assert W != 0
        general,answer,conditions = combine([y1,y2],yp,values=values)
        record(j,title,"scalar-variation","variation-second",1,("3.6","4.6"),
               "Mixed" if values or j in (113,116,117) else "Medium" if j in (106,108,114,115) else "Hard",
               10+j%5+int(bool(values)),4,
               "Use variation of parameters on the indicated interval. The homogeneous basis is given."
               + (" Apply the initial conditions." if values else "")
               + display(variable_ode(lead,p,q,sp.simplify(lead*g)) + r",\quad y_1=" + latex(y1) + r",\quad y_2=" + latex(y2)
                         + r",\quad x\in " + domain + (r",\quad " + ivp_latex(values,0) if values else "")),
               ["Divide by the leading coefficient before identifying the forcing term $g$.",
                r"Use $u_1'=-y_2 g/W$ and $u_2'=y_1 g/W$. Preserve the order of the basis when taking $W$."],
               math(eq(w,answer)) + real_interval(domain),
               ["Normalize the equation. The standard-form forcing is " + math(g) + ".",
                "Use the given homogeneous basis in its stated order. Compute "
                + math(r"W=y_1y_2'-y_1'y_2=" + latex(W)) + ", which is nonzero on " + math(domain) + ".",
                "Solve the two parameter equations. They give "
                + math(r"u_1'=-\frac{y_2g}{W}=" + latex(d1) + r",\quad u_2'=\frac{y_1g}{W}=" + latex(d2)) + ".",
                "Integrate to obtain " + math(r"u_1=" + latex(u1) + r",\quad u_2=" + latex(u2))
                + ". Constants of integration are already represented by the homogeneous part.",
                "Build the particular solution $u_1y_1+u_2y_2$ and add the complementary part, giving "
                + math(eq(w,general)) + "."] + conditions,
               "Differentiate the parameter primitives and substitute the particular solution into the normal-form equation."
               + (" Evaluate the initial values from the full solution." if values else ""),
               "variation",["Fundamental pairs","2×2 determinants","Product rule"],
               tags=("variation-second","standard-form","wronskian")
               + (("initial-value",) if values else ()))


def variation_higher():
    cases = [
        ("Third-order variation with logarithmic forcing", [(0,3)],[],sp.log(x)/x,1,r"(0,\infty)",1,None,False),
        ("Third-order stable and unstable modes with one constant mode", [(0,1),(1,1),(-1,1)],[],1/(1+E(x)),1,
         r"\mathbb R",0,[1,0,-1],False),
        ("Variation of parameters with a nonmonic third-order operator", [(0,2),(2,1)],[],(x+1)*E(2*x),3,
         r"\mathbb R",0,None,False),
        ("A third-order Wronskian with real and oscillatory columns", [(-1,1)],[(0,2,1)],K(x),1,
         r"\mathbb R",0,None,False),
        ("Four polynomial modes with rational forcing", [(0,4)],[],1/(1+x*x),1,
         r"\mathbb R",0,[0,1,0,-2],False),
        ("Fourth-order repeated modes with exact quadratures", [(1,2),(-1,2)],[],1/(1+E(x)),1,
         r"\mathbb R",0,None,True),
    ]
    for j,(title,real,pairs,g,lead,domain,at,values,unevaluated) in enumerate(cases,120):
        poly,basis,roots = spectrum(real,pairs)
        n = len(basis)
        matrix = sp.Matrix([[diff(fn,k) for fn in basis] for k in range(n)])
        W = sp.simplify(matrix.det())
        rhs = sp.Matrix([0]*(n-1)+[g])
        derivatives = []
        for col in range(n):
            replaced = matrix.copy()
            replaced[:,col] = rhs
            derivatives.append(sp.simplify(replaced.det()/W))
        for entry in matrix*sp.Matrix(derivatives)-rhs:
            zero(entry)
        coefficients = [quadrature(value,at) if unevaluated else sp.integrate(value,x) for value in derivatives]
        for primitive,derivative in zip(coefficients,derivatives):
            zero(diff(primitive)-derivative)
        yp = sum(coefficient*fn for coefficient,fn in zip(coefficients,basis))
        verify_constant(poly,basis,yp,g)
        general,answer,conditions = combine(basis,yp,values=values)
        function_line = r",\quad ".join(f"y_{i}=" + latex(fn) for i,fn in enumerate(basis,1))
        derivatives_line = r",\quad ".join(f"u_{i}'=" + latex(fn) for i,fn in enumerate(derivatives,1))
        parameter_line = r",\quad ".join(f"u_{i}=" + latex(fn) for i,fn in enumerate(coefficients,1))
        record(j,title,"scalar-variation","variation-higher",2,("4.4","4.6"),
               "Mixed" if n==4 or j==121 else "Hard",16+2*n,4,
               "Solve by variation of parameters using the basis shown."
               + (" An exact definite-integral form is acceptable." if unevaluated else "")
               + (" Apply all initial conditions." if values else "")
               + display(ode_latex(lead*poly,lead*g)) + display(function_line + r",\quad x\in " + domain)
               + (display(ivp_latex(values,0)) if values else ""),
               ["Build a matrix with basis functions in its columns and derivatives down the rows.",
                "Solve the linear system for the parameter derivatives with zero right-hand entries above the normalized forcing."],
               math(eq(w,answer)) + real_interval(domain),
               ["Divide by the leading coefficient to identify the forcing " + math(g)
                + ". The characteristic roots are " + math(roots) + ", confirming the stated basis.",
                "Its Wronskian matrix is " + math(matrix) + ", with determinant " + math(W) + ".",
                "Solve $M\\mathbf{u}'=\\mathbf{b}$ with " + math(r"\mathbf{b}=" + latex(rhs))
                + ". Replacing each column in turn and dividing the resulting determinant by $W$ gives "
                + math(derivatives_line) + ".",
                ("Use exact integrals from the base point to keep the quadratures explicit: " if unevaluated else
                 "Integrate each parameter derivative: ") + math(parameter_line) + ".",
                "Use $y_p=\\sum_j u_j y_j$ and add the homogeneous solution. The general result is "
                + math(eq(w,general)) + "."] + conditions,
               "Check the parameter derivative system, differentiate the resulting particular solution and substitute it into the normalized ODE."
               + (" Test each initial derivative as well." if values else ""),
               "variation",["Higher-order fundamental systems","Cramer's rule","Symbolic integration"],
               tags=("variation-higher","wronskian","fundamental")
               + (("initial-value",) if values else ()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true",help="Verify the bank without rebuilding its JSON")
    args = parser.parse_args()
    for builder in (first_order,theory,homogeneous,coefficients,variation_second,variation_higher):
        builder()
        print(builder.__name__,len(PROBLEMS),flush=True)
    assert len(PROBLEMS)==125
    by_topic = Counter(row["topic"] for row in PROBLEMS)
    assert by_topic == {"first-order":25,"theory":20,"homogeneous":25,"coefficients":35,"scalar-variation":20}
    assert Counter(row["source"]["style"] for row in PROBLEMS)=={"Zill":91,"Boyce":34}
    assert len({row["question"] for row in PROBLEMS})==125
    out = Path(__file__).resolve().parents[1] / "src" / "data" / "scalar.json"
    content = json.dumps(PROBLEMS,ensure_ascii=False,indent=2) + "\n"
    if args.check:
        assert out.read_text() == content, "Source data differ. Re-run the generator without --check."
    else:
        out.parent.mkdir(parents=True,exist_ok=True)
        out.write_text(content)
    counts = Counter(row["verification"] for row in PROBLEMS)
    print(f"Validated {len(PROBLEMS)} scalar exercises: {counts['symbolic']} symbolic, {counts['manual']} manual.")


if __name__=="__main__":
    main()
