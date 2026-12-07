import type { Formula } from '../core/types'

const math = String.raw

export const formulas: Formula[] = [
  {
    id: 'classification', title: 'Classifying and checking an ODE', topic: 'first-order', subtopic: 'classification',
    source: 'Boyce §§1.2–1.3',
    recognize: 'Identify the independent and dependent variables, the highest derivative, and any products or powers of the dependent variable or its derivatives.',
    standard: math`$a_n(t)y^{(n)}+\cdots+a_1(t)y'+a_0(t)y=g(t)$, with $a_n(t)\ne0$ on the interval.`,
    formula: 'The order is the highest derivative present. In a linear ODE, coefficients depend only on the independent variable, and the dependent variable and each derivative enter linearly.',
    steps: ['Identify the order and any points where the leading coefficient vanishes.', 'Compare the equation with the linear form.', 'For a proposed solution, differentiate it, substitute into the original equation and then test each initial condition.'],
    example: math`Consider $t^2y'-2ty=0$ on $(0,\infty)$. The highest derivative is $y'$ and both coefficients depend only on $t$, so the equation is first-order, linear and homogeneous.

For $y=3t^2$, substitution gives $t^2(6t)-2t(3t^2)=0$. This solution also meets $y(1)=3$.`,
    mistakes: ['Losing a negative sign while moving terms to standard form.', 'Treating a coefficient such as $t^2$ as evidence of nonlinearity.', 'Classifying by the highest power of a derivative.'],
    verify: 'Evaluate the original equation everywhere on the claimed interval and check the initial data separately.',
    kazakh: 'Теңдеудің реті — order of the equation. Сызықтық теңдеу — linear equation.',
    problemIds: ['S021', 'S022', 'S024'],
  },
  {
    id: 'linear', title: 'First-order integrating factor', topic: 'first-order', subtopic: 'linear',
    source: 'Boyce §2.1',
    recognize: math`After division by the coefficient of $y'$, the equation is linear in $y$ and $y'$.`,
    standard: math`$y'+p(t)y=q(t)$ on an interval where $p$ and $q$ are continuous.`,
    formula: math`$$\mu(t)=e^{\int p(t)\,dt},\qquad y(t)=\frac{\int\mu(t)q(t)\,dt+C}{\mu(t)}.$$`,
    steps: ['Divide by the coefficient of the derivative and isolate the forcing term.', 'Integrate the coefficient of the dependent variable to obtain the integrating factor.', math`Multiply through so the left-hand side is $(\mu y)'$. Integrate and use the initial condition.`],
    example: math`Solve $y'-3y=2e^t$, $y(0)=1$. Take $\mu=e^{-3t}$. Then $(e^{-3t}y)'=2e^{-2t}$, so $y=Ce^{3t}-e^t$.

The initial condition gives $C=2$. Substitution gives $y'-3y=2e^t$.`,
    mistakes: [math`Using $e^{-\int p}$ when the equation already has the form $y'+py=q$.`, 'Forgetting to multiply the forcing term by the integrating factor.'],
    verify: math`Check $\mu'=p\mu$, then recompute $y'+py$ and the initial value.`,
    kazakh: 'Интегралдаушы көбейткіш — integrating factor.',
    problemIds: ['S001', 'S003', 'S005'],
  },
  {
    id: 'separable', title: 'Separation of variables', topic: 'first-order', subtopic: 'separable',
    source: 'Boyce §2.2',
    recognize: 'The right-hand side can be factored into a function of the independent variable times a function of the dependent variable.',
    standard: math`$y'=g(t)h(y)$.`,
    formula: math`$$\int\frac{dy}{h(y)}=\int g(t)\,dt+C\qquad\text{where }h(y)\ne0.$$`,
    steps: [math`Record every constant solution given by $h(y)=0$.`, 'Separate and integrate on a branch where the denominator is nonzero.', 'Use the initial value to select the constant, branch and largest interval of validity.'],
    example: math`Solve $y'=2ty^2$, $y(0)=-1$. The equilibrium $y=0$ is possible for other data. For nonzero $y$, integration gives $-1/y=t^2+C$, so $C=1$.

Thus $y=-1/(1+t^2)$ for all real $t$. Its derivative is $2t/(1+t^2)^2$.`,
    mistakes: ['Dropping the minus sign when integrating a negative power.', 'Losing an equilibrium by dividing by its defining factor.', 'Dropping absolute values from a logarithm before selecting a branch.'],
    verify: 'Differentiate the explicit or implicit relation, then check the initial value and denominator on the interval.',
    kazakh: 'Айнымалылары ажыратылатын теңдеу — separable equation. Тепе-теңдік шешім — equilibrium solution.',
    problemIds: ['S009', 'S010', 'S012'],
  },
  {
    id: 'uniqueness', title: 'Existence and uniqueness', topic: 'first-order', subtopic: 'uniqueness',
    source: 'Boyce §2.4',
    recognize: 'Use continuity hypotheses to determine where an initial-value problem has a solution and where that solution is unique.',
    standard: math`Linear $y'+p(t)y=q(t)$ or general $y'=f(t,y)$ with $y(t_0)=y_0$.`,
    formula: math`Continuous $p,q$ on an interval containing $t_0$ ensure a unique linear solution throughout that interval. Continuous $f$ near $(t_0,y_0)$ gives local existence. Continuity of both $f$ and $f_y$ on a rectangle around the initial point gives local existence and uniqueness.`,
    steps: ['Put the equation in standard form and find singularities introduced by division.', 'For the linear case, take the connected interval of coefficient continuity containing the initial point.', math`For the general case, check $f$ and $f_y$ around the initial point and report what the hypotheses imply.`],
    example: math`For $(t+2)y'-y=t^2$ with $y(0)=1$, the coefficients after division are continuous on $(-2,\infty)$. The linear theorem gives a unique solution throughout this interval.

At $t=-2$, the coefficient of $y'$ vanishes. The theorem alone does not determine whether an individual solution can be continued through that point.`,
    mistakes: [math`Checking $f_y$ at a point while ignoring its continuity nearby.`, 'Calling a solution nonunique just because a sufficient hypothesis fails.'],
    verify: 'Confirm that the initial point lies inside the stated interval or rectangle and that every coefficient used there is continuous.',
    kazakh: 'Бар болу — existence. Жалғыздық — uniqueness.',
    problemIds: ['S023', 'S025'],
  },
  {
    id: 'exact', title: 'Exact equations and integrating factors', topic: 'first-order', subtopic: 'exact',
    source: 'Boyce §2.6',
    recognize: 'Write the equation as a differential form. Check whether its coefficients can be partial derivatives of one potential.',
    standard: math`$M(x,y)\,dx+N(x,y)\,dy=0$, with $M,N$ continuously differentiable on a simply connected region.`,
    formula: math`$$M_y=N_x\ \Longrightarrow\ F_x=M,\ F_y=N,\ F(x,y)=C.$$
If $(M_y-N_x)/N$ depends only on $x$, take $\mu(x)=e^{\int (M_y-N_x)/N\,dx}$. If $(N_x-M_y)/M$ depends only on $y$, take $\mu(y)=e^{\int (N_x-M_y)/M\,dy}$. Use these formulas where the corresponding denominator is nonzero.`,
    steps: [math`Compute $M_y$ and $N_x$. If they differ, test the one-variable ratios or use a supplied factor.`, math`Integrate the new $M$ in $x$, leaving an unknown function of $y$.`, math`Differentiate in $y$ to recover that unknown function from $N$. Use the initial point to determine $C$.`],
    example: math`Solve $(2xy+3)\,dx+(x^2+4y)\,dy=0$ through $(1,1)$. Both cross-partials are $2x$. Integrating $M$ gives $F=x^2y+3x+g(y)$.

Matching $F_y=x^2+4y$ gives $g'=4y$ and $F=x^2y+3x+2y^2$. The solution is $F=6$, locally on the branch through $(1,1)$ where $F_y=5$.

For $(3y+4x)\,dx+x\,dy=0$ on $x>0$, the cross-partials are $3$ and $1$. The ratio $(M_y-N_x)/N=2/x$ gives $\mu=x^2$. The new coefficients are the partial derivatives of $F=x^3y+x^4$, so the solution is $x^3y+x^4=C$.`,
    mistakes: ['Reversing the numerator of a one-variable integrating-factor formula.', 'Omitting the unknown function of the other variable from the potential.'],
    verify: math`Differentiate $F$ to check $F_x=M$ and $F_y=N$ after any integrating factor, then check the initial point.`,
    kazakh: 'Дәл дифференциалдық теңдеу — exact differential equation.',
    problemIds: ['S015', 'S017', 'S020'],
  },
  {
    id: 'fundamental', title: 'Superposition and fundamental solutions', topic: 'theory', subtopic: 'fundamental',
    source: 'Boyce §§3.2, 4.1',
    recognize: 'You have solutions of a linear homogeneous ODE and need to decide whether they span the entire solution space.',
    standard: math`$L[y]=0$, where $L[y]=y''+p(t)y'+q(t)y$ and the coefficients are continuous on an interval $I$.`,
    formula: math`$$W(y_1,y_2)(t_0)\ne0\ \Longrightarrow\ y=C_1y_1+C_2y_2\quad(t\in I).$$`,
    steps: ['Verify each candidate solves the same homogeneous equation.', 'Evaluate their Wronskian at an ordinary point.', 'Use the independent functions as a basis and solve the linear equations imposed by any initial data.'],
    example: math`For $y''-4y=0$, both $e^{2t}$ and $e^{-2t}$ solve the equation. At $t=0$ their Wronskian is $-2-2=-4$.

For $y(0)=1$ and $y'(0)=0$, solve $C_1+C_2=1$ and $2C_1-2C_2=0$. This gives $y=(e^{2t}+e^{-2t})/2$.`,
    mistakes: ['Treating two scalar multiples as independent.', 'Adding two solutions of the same forced equation and assuming the sum has the original forcing.'],
    verify: 'Check the original equation, a nonzero Wronskian, and every prescribed value or derivative at the initial point.',
    kazakh: 'Фундаменталдық шешімдер жүйесі — fundamental solution set.',
    problemIds: ['S039', 'S040', 'S041'],
  },
  {
    id: 'wronskian', title: 'Wronskian and independence', topic: 'theory', subtopic: 'wronskian',
    source: 'Boyce §§3.2, 4.1',
    recognize: 'A determinant of values and successive derivatives can establish independence.',
    standard: math`$W(y_1,y_2)=\det\begin{pmatrix}y_1&y_2\\y_1'&y_2'\end{pmatrix}$.`,
    formula: math`$$W(y_1,y_2)=y_1y_2'-y_2y_1'.$$
For $n$ functions, use rows of derivative orders $0,1,\ldots,n-1$. A nonzero Wronskian at any point proves linear independence. For $n$ solutions of the same regular homogeneous order-$n$ linear ODE, a zero at a single point implies dependence.`,
    steps: ['Fix the order of the functions in the determinant columns.', 'Differentiate the functions accurately.', 'Evaluate the determinant and apply the conclusion appropriate to the hypotheses.'],
    example: math`Take $y_1=t^2$ and $y_2=t^3$ on $(0,\infty)$. Then $W=t^2(3t^2)-t^3(2t)=t^4>0$, so the functions are independent.

On $\mathbb R$ they remain independent even though $W(0)=0$. They cannot be two solutions of a single regular homogeneous second-order linear ODE on an interval through $0$.`,
    mistakes: ['Reversing the cross-product order while keeping the same column order.', 'Concluding dependence for arbitrary functions from one zero.'],
    verify: 'Evaluate the displayed determinant directly at a simple point or check the result against Abel’s identity under its hypotheses.',
    kazakh: 'Вронский анықтауышы — Wronskian. Сызықтық тәуелсіздік — linear independence.',
    problemIds: ['S026', 'S034', 'S035'],
  },
  {
    id: 'abel', title: 'Abel’s identity', topic: 'theory', subtopic: 'abel',
    source: 'Boyce §§3.2, 4.1',
    recognize: 'You know the Wronskian value at one point or need to determine whether it can vanish without solving the homogeneous ODE.',
    standard: math`$y^{(n)}+p_{n-1}(t)y^{(n-1)}+\cdots+p_0(t)y=0$ on an interval where the normalized coefficients are continuous.`,
    formula: math`$$W'=-p_{n-1}(t)W,\qquad W(t)=W(t_0)e^{-\int_{t_0}^{t}p_{n-1}(s)\,ds}.$$`,
    steps: ['Normalize the coefficient of the highest derivative.', 'Read the coefficient of the next-highest derivative.', 'Integrate with the negative sign and scale by the given Wronskian value.'],
    example: math`For $ty''-2y'+ty=0$ on $(0,\infty)$ with $W(1)=3$, the normalized coefficient of $y'$ is $-2/t$.

Then $W(t)=3e^{\int_1^t 2/s\,ds}=3t^2$. It is nonzero on the whole interval.`,
    mistakes: ['Reading the coefficient before normalization.', 'Dropping the negative sign in the exponent.'],
    verify: math`Check that $W'$ equals $-p_{n-1}W$ and that $W(t_0)$ matches the given value.`,
    kazakh: 'Абель тепе-теңдігі — Abel’s identity.',
    problemIds: ['S034', 'S036', 'S038'],
  },
  {
    id: 'reduction', title: 'Reduction of order', topic: 'theory', subtopic: 'reduction',
    source: 'Boyce §3.4',
    recognize: 'One nonzero solution of a second-order homogeneous linear equation is already known.',
    standard: math`$y''+p(t)y'+q(t)y=0$, with $y_1$ nowhere zero on the chosen interval.`,
    formula: math`$$y_2=y_1u,\qquad u'=\frac{e^{-\int p(t)\,dt}}{y_1^2},\qquad W(y_1,y_2)=y_1^2u'.$$`,
    steps: [math`Set $y=y_1u$ and use the known equation for $y_1$ to cancel all terms containing $u$ alone.`, math`Solve the resulting first-order equation for $u'$ and integrate once.`, 'Choose a nonzero scale and discard the additive integration constant that only reproduces a multiple of the first solution.'],
    example: math`Given $y_1=t$ for $t^2y''-2ty'+2y=0$ on $(0,\infty)$, we have $p=-2/t$. Thus $u'=t^2/t^2=1$. Take $u=t$ to give $y_2=t^2$.

The Wronskian is $t(2t)-t^2=t^2$, so the general solution is $C_1t+C_2t^2$.`,
    mistakes: [math`Forgetting the two terms containing $y_1'u'$ in the second derivative.`, math`Using $y_1$ instead of $y_1^2$ in the denominator.`],
    verify: 'Substitute the new solution into the original equation and show that the Wronskian is nonzero on the chosen interval.',
    kazakh: 'Ретті төмендету — reduction of order.',
    problemIds: ['S026', 'S029', 'S032'],
  },
  {
    id: 'higher-theory', title: 'Higher-order linear theory', topic: 'theory', subtopic: 'higher-theory',
    source: 'Boyce §4.1',
    recognize: 'An order-$n$ linear equation requires a fundamental set of $n$ homogeneous solutions and may prescribe $n$ initial values at one point.',
    standard: math`$y^{(n)}+p_{n-1}(t)y^{(n-1)}+\cdots+p_0(t)y=g(t)$.`,
    formula: math`$$y=y_p+\sum_{j=1}^{n}C_jy_j.$$
Continuity of the normalized coefficients and $g$ on an interval containing $t_0$ gives a unique solution for prescribed values of $y(t_0),y'(t_0),\ldots,y^{(n-1)}(t_0)$.`,
    steps: ['Normalize the leading coefficient and identify a connected interval of continuity.', 'Find a particular solution and a homogeneous basis with a nonzero Wronskian.', 'Apply the initial values to the full expression, including the particular solution.'],
    example: math`For $y'''=6$, use the homogeneous basis $1,t,t^2$ with Wronskian $2$. A particular solution is $t^3$.

For $(y(0),y'(0),y''(0))=(2,-1,4)$, the coefficients of $1,t,t^2$ are $2,-1,2$. Hence $y=t^3+2t^2-t+2$.`,
    mistakes: [math`Using a zero of the leading coefficient as $t_0$ in the regular theorem.`, 'Confusing initial conditions at one point with conditions prescribed at different points.'],
    verify: 'Differentiate to the order required by the original equation and check every initial derivative.',
    kazakh: 'Жоғары ретті сызықтық теңдеу — higher-order linear equation.',
    problemIds: ['S041', 'S043', 'S045'],
  },
  {
    id: 'real-roots', title: 'Distinct real characteristic roots', topic: 'homogeneous', subtopic: 'real-roots',
    source: 'Boyce §3.1',
    recognize: 'A homogeneous second-order ODE has constant coefficients and two distinct real characteristic roots.',
    standard: math`$ay''+by'+cy=0,\quad a\ne0$.`,
    formula: math`$$ar^2+br+c=0,\qquad y=C_1e^{r_1t}+C_2e^{r_2t}\quad(r_1\ne r_2\text{ real}).$$`,
    steps: [math`Substitute $y=e^{rt}$ and divide by $e^{rt}$.`, 'Factor or solve the quadratic, then form a basis of exponentials.', 'Use any two initial data to determine the constants.'],
    example: math`For $y''+y'-6y=0$, the polynomial factors as $(r+3)(r-2)$. Hence $y=C_1e^{-3t}+C_2e^{2t}$.

For $y(0)=1$, $y'(0)=2$, the equations are $C_1+C_2=1$ and $-3C_1+2C_2=2$. The solution is $y=e^{2t}$.`,
    mistakes: ['Reading the root of a factor with the wrong sign.', 'Forgetting the factor of the root when differentiating an exponential.'],
    verify: 'Check the roots in the characteristic polynomial and confirm that the final solution satisfies the initial data.',
    kazakh: 'Әртүрлі нақты түбірлер — distinct real roots.',
    problemIds: ['S046', 'S047', 'S048'],
  },
  {
    id: 'complex-roots', title: 'Complex characteristic roots', topic: 'homogeneous', subtopic: 'complex-roots',
    source: 'Boyce §3.3',
    recognize: 'A real constant-coefficient second-order homogeneous ODE has a negative characteristic discriminant.',
    standard: math`$ay''+by'+cy=0,\quad b^2-4ac<0$.`,
    formula: math`$$r=\alpha\pm i\beta,\quad \beta>0,\qquad y=e^{\alpha t}(C_1\cos\beta t+C_2\sin\beta t).$$`,
    steps: ['Compute the real part and positive imaginary magnitude from the quadratic roots.', 'Use the real and imaginary parts of the complex exponential as a real basis.', 'Apply the initial data after differentiating both the exponential and trigonometric factors.'],
    example: math`For $y''+4y'+13y=0$, the roots are $-2\pm3i$. With $y(0)=0$ and $y'(0)=6$, the cosine coefficient is $0$ and $3C_2=6$.

Thus $y=2e^{-2t}\sin 3t$.`,
    mistakes: ['Using the full discriminant magnitude as the frequency.', math`Writing the derivative of $\cos(\beta t)$ as $+\beta\sin(\beta t)$.`],
    verify: 'Reconstruct the quadratic from the conjugate pair and check both initial values.',
    kazakh: 'Комплекс түйіндес түбірлер — complex conjugate roots.',
    problemIds: ['S050', 'S051', 'S052'],
  },
  {
    id: 'repeated-roots', title: 'Repeated characteristic roots', topic: 'homogeneous', subtopic: 'repeated-roots',
    source: 'Boyce §3.4',
    recognize: 'A constant-coefficient characteristic polynomial has a repeated real root.',
    standard: math`$ay''+by'+cy=0$ with $ar^2+br+c=a(r-r_0)^2$.`,
    formula: math`$$y=(C_1+C_2t)e^{r_0t}.$$`,
    steps: ['Confirm the multiplicity by factoring the polynomial.', math`Include $e^{r_0t}$ and $te^{r_0t}$ for a double root.`, 'Apply the conditions using the product rule for the second basis function.'],
    example: math`For $y''-6y'+9y=0$, the only root is $3$ with multiplicity two. With $y(0)=2$ and $y'(0)=1$, we get $C_1=2$ and $3C_1+C_2=1$.

Therefore $y=(2-5t)e^{3t}$.`,
    mistakes: [math`Writing the same exponential twice and losing an independent solution.`, math`Omitting the derivative of $t$ in $(te^{r_0t})'$.`],
    verify: math`Check that $(D-r_0)^2y=0$ and that the two initial data agree.`,
    kazakh: 'Еселі түбір — repeated root.',
    problemIds: ['S053', 'S054', 'S055'],
  },
  {
    id: 'higher-homogeneous', title: 'Higher-order characteristic bases', topic: 'homogeneous', subtopic: 'higher-homogeneous',
    source: 'Boyce §4.2',
    recognize: 'A homogeneous ODE of order at least three has constant coefficients.',
    standard: math`$P(D)y=0,\quad D=d/dt$.`,
    formula: math`For a real root $r$ of multiplicity $m$, use $t^ke^{rt}$ for $0\le k<m$. For a conjugate pair $\alpha\pm i\beta$ of multiplicity $m$ each, use $t^ke^{\alpha t}\cos\beta t$ and $t^ke^{\alpha t}\sin\beta t$ for the same range of $k$.`,
    steps: ['Factor the characteristic polynomial with all multiplicities.', 'Build a real basis for each root or pair.', 'Count basis functions and check that the total equals the order.'],
    example: math`For $y^{(4)}+8y''+16y=0$, the polynomial is $(r^2+4)^2$. The roots $\pm2i$ each have multiplicity two.

The general solution is $(C_1+C_2t)\cos2t+(C_3+C_4t)\sin2t$. The operator $D^2+4$ kills $\cos2t$ and $\sin2t$, and maps $t\cos2t$ and $t\sin2t$ to $-4\sin2t$ and $4\cos2t$, respectively.`,
    mistakes: ['Multiplying only the cosine term by the powers of the independent variable.', 'Counting a conjugate pair as one solution function.'],
    verify: 'Apply each factor the stated number of times and confirm that the result vanishes.',
    kazakh: 'Сипаттамалық көпмүше — characteristic polynomial.',
    problemIds: ['S056', 'S061', 'S069'],
  },
  {
    id: 'undetermined', title: 'Undetermined coefficients', topic: 'coefficients', subtopic: 'undetermined',
    source: 'Boyce §3.5',
    recognize: 'A constant-coefficient linear ODE has polynomial, exponential, or sinusoidal forcing, or a product or sum of these forms.',
    standard: math`$P(D)y=g(t)$ with constant coefficients and $g$ from the usual finite derivative families.`,
    formula: math`A forcing $e^{\alpha t}(A(t)\cos\beta t+B(t)\sin\beta t)$ of polynomial degree at most $m$ gives the trial $t^s e^{\alpha t}(U_m(t)\cos\beta t+V_m(t)\sin\beta t)$, where $s$ is the multiplicity of $\alpha+i\beta$ in $P$. For $\beta=0$ use only the exponential times one polynomial.`,
    steps: ['Find the homogeneous solution and split the forcing into families.', 'Build a trial with all polynomial and trigonometric companion terms, using the resonance multiplier if required.', 'Substitute, equate independent coefficients and add the homogeneous solution.'],
    example: math`Solve $y''-y=3t-2$. The homogeneous basis is $e^t,e^{-t}$. For $y_p=At+B$, substitution gives $-At-B=3t-2$.

Hence $y=C_1e^t+C_2e^{-t}-3t+2$.`,
    mistakes: ['Dropping the sine companion for a cosine forcing term.', 'Equating the trial expression to the forcing before applying the differential operator.'],
    verify: 'Compute the operator applied to the particular solution and compare term by term with the forcing.',
    kazakh: 'Анықталмаған коэффициенттер әдісі — method of undetermined coefficients.',
    problemIds: ['S076', 'S077', 'S078'],
  },
  {
    id: 'resonance', title: 'Resonance and trial multipliers', topic: 'coefficients', subtopic: 'resonance',
    source: 'Boyce §§3.5, 4.3',
    recognize: 'At least one function in the naive particular trial already belongs to the homogeneous solution.',
    standard: math`$P(D)y=e^{at}Q_m(t)$, with $a$ a root of multiplicity $s$ of $P$. The conjugate-pair version uses $a\pm ib$.`,
    formula: math`$$y_p=t^se^{at}U_m(t),\qquad P(D)\big(e^{at}v\big)=e^{at}P(D+a)v.$$`,
    steps: ['Factor the original operator.', 'Determine the exact multiplicity of the forcing root in that operator.', 'Multiply the full trial for that forcing family by the corresponding power of the independent variable and solve for its coefficients.'],
    example: math`For $y''-4y'+4y=8e^{2t}$, $P(D)=(D-2)^2$. Since $2$ is a double root, use $y_p=At^2e^{2t}$.

The shift rule gives $(D-2)^2(At^2e^{2t})=2Ae^{2t}$, so $A=4$. Thus $y=(C_1+C_2t+4t^2)e^{2t}$.`,
    mistakes: ['Using one extra power for every resonance regardless of root multiplicity.', 'Multiplying only one component of a coupled sine-cosine trial.'],
    verify: 'Apply the original operator to the shifted trial and confirm every resonance factor was counted in the original characteristic polynomial.',
    kazakh: 'Резонанс — resonance. Еселік — multiplicity.',
    problemIds: ['S081', 'S082', 'S084'],
  },
  {
    id: 'higher-undetermined', title: 'Higher-order undetermined coefficients', topic: 'coefficients', subtopic: 'higher-undetermined',
    source: 'Boyce §4.3',
    recognize: 'A higher-order constant-coefficient ODE has forcing with finite derivative families.',
    standard: math`$P(D)y=g_1(t)+\cdots+g_k(t)$, with $P$ a polynomial of degree at least three.`,
    formula: math`$$y=y_h+\sum_{j=1}^{k}y_{p,j},\qquad P(D)y_{p,j}=g_j.$$`,
    steps: ['Find the homogeneous basis before choosing any trials.', 'Determine the resonance multiplier separately for each distinct forcing family.', 'Apply the operator to each trial and combine the fitted particular solutions.'],
    example: math`For $y'''-y'=4+6e^t$, the operator is $D(D-1)(D+1)$. Constant forcing resonates at $0$ and exponential forcing resonates at $1$. Use $At+Bte^t$.

We have $P(D)(At)=-A$ and $P(D)(Bte^t)=2Be^t$, so $A=-4$, $B=3$. The full solution is $C_1+C_2e^t+C_3e^{-t}-4t+3te^t$.`,
    mistakes: ['Using a resonance multiplier from one forcing term on the entire sum.', 'Forgetting a homogeneous root at zero.'],
    verify: 'Apply the full operator to each family and sum the resulting forcing terms.',
    kazakh: 'Жоғары ретті біртекті емес теңдеу — higher-order nonhomogeneous equation.',
    problemIds: ['S094', 'S098', 'S103'],
  },
  {
    id: 'annihilator', title: 'Annihilator method', topic: 'coefficients', subtopic: 'annihilator',
    source: 'Zill §4.5',
    recognize: 'A constant-coefficient operator can kill the forcing term after finitely many differentiations.',
    standard: math`$P(D)y=g(t)$ and $A(D)g=0$. Therefore $A(D)P(D)y=0$.`,
    formula: math`$t^m e^{at}$ is annihilated by $(D-a)^{m+1}$. For $e^{at}$ times a degree-$m$ polynomial times sine or cosine at frequency $b\ne0$, use $[(D-a)^2+b^2]^{m+1}$. For several families, take the least common multiple of their annihilators.`,
    steps: ['Identify an annihilator for each forcing family.', 'Factor the combined operator and compare its roots and multiplicities to those of the original operator.', 'Use the new basis terms as the particular trial. Fit their coefficients in the original forced equation.'],
    example: math`For $y''+4y=12\cos2t$, the annihilator is $D^2+4$. The combined operator is $(D^2+4)^2$, adding the terms $t\cos2t$ and $t\sin2t$.

Since $(D^2+4)(t\cos2t)=-4\sin2t$ and $(D^2+4)(t\sin2t)=4\cos2t$, the particular solution is $3t\sin2t$. The homogeneous terms are $C_1\cos2t+C_2\sin2t$.`,
    mistakes: ['Using unrestricted coefficients from the enlarged homogeneous equation.', 'Omitting the existing factor when counting combined multiplicities.'],
    verify: 'Check that the annihilator kills the forcing and that the fitted particular solution gives the exact forcing under the original operator.',
    kazakh: 'Жоюшы оператор — annihilator operator.',
    problemIds: ['S071', 'S073', 'S075'],
  },
  {
    id: 'variation-second', title: 'Second-order variation of parameters', topic: 'scalar-variation', subtopic: 'variation-second',
    source: 'Boyce §3.6',
    recognize: 'A second-order linear equation has a known homogeneous basis and an arbitrary continuous forcing term.',
    standard: math`$y''+p(t)y'+q(t)y=g(t)$ on an interval where the normalized coefficients and forcing are continuous.`,
    formula: math`$$W=y_1y_2'-y_2y_1',\quad u_1'=-\frac{y_2g}{W},\quad u_2'=\frac{y_1g}{W},\qquad y_p=u_1y_1+u_2y_2.$$`,
    steps: ['Normalize the equation and compute the Wronskian in the chosen basis order.', math`Set $u_1'y_1+u_2'y_2=0$ and $u_1'y_1'+u_2'y_2'=g$. Solve for the parameter derivatives.`, 'Integrate, form the particular solution and add the homogeneous solution.'],
    example: math`For $y''-y=e^{-t}$, choose $y_1=e^t$, $y_2=e^{-t}$, so $W=-2$. Then $u_1'=e^{-2t}/2$ and $u_2'=-1/2$.

Take $u_1=-e^{-2t}/4$, $u_2=-t/2$. Their contribution $-e^{-t}/4$ is homogeneous, so a simpler particular solution is $-te^{-t}/2$. Direct differentiation yields $y_p''-y_p=e^{-t}$.`,
    mistakes: ['Losing the explicit minus sign in the first parameter derivative.', 'Using the unnormalized forcing inside the parameter formulas.'],
    verify: 'Check both auxiliary equations for the parameter derivatives, then substitute the particular solution into the original ODE.',
    kazakh: 'Параметрлерді вариациялау — variation of parameters.',
    problemIds: ['S106', 'S110', 'S117'],
  },
  {
    id: 'variation-higher', title: 'Higher-order variation of parameters', topic: 'scalar-variation', subtopic: 'variation-higher',
    source: 'Boyce §4.4',
    recognize: 'An order-$n$ linear ODE has a known homogeneous basis and a forcing term.',
    standard: math`$L[y]=g(t)$ with leading coefficient $1$ and $n$ known independent homogeneous solutions $y_1,\ldots,y_n$.`,
    formula: math`$$R(t)u'(t)=(0,\ldots,0,g(t))^T,\qquad R_{kj}(t)=y_j^{(k-1)}(t),\qquad y_p=\sum_{j=1}^n u_jy_j.$$`,
    steps: ['Put the forcing in normalized form and build the Wronskian matrix in derivative order.', 'Solve the linear system for the parameter derivatives, using the forcing only in the last row.', 'Integrate each parameter derivative and combine with the homogeneous basis.'],
    example: math`Solve $y'''=1/t$ on $(0,\infty)$. For the basis $1,t,t^2/2$, the triangular Wronskian matrix yields $u_3'=1/t$, $u_2'=-1$, and $u_1'=t/2$.

Take $u_3=\ln t$, $u_2=-t$, $u_1=t^2/4$. This gives $y_p=t^2\ln t/2-3t^2/4$, and the last polynomial term can be absorbed into the homogeneous solution. The third derivative is $1/t$.`,
    mistakes: ['Putting the forcing in the first row of the Wronskian system.', 'Treating current parameter values as the unknowns when the system determines their derivatives.'],
    verify: 'Multiply the Wronskian matrix by the solved derivatives and differentiate the final expression to the original order.',
    kazakh: 'Жоғары ретті параметрлер вариациясы — higher-order variation of parameters.',
    problemIds: ['S120', 'S122', 'S125'],
  },
  {
    id: 'matrix-algebra', title: 'Matrix algebra and inverses', topic: 'matrices', subtopic: 'matrix-algebra',
    source: 'Boyce §7.2',
    recognize: 'A determinant, matrix product, inverse or linear solve is needed before you can continue with a system.',
    standard: math`$A=\begin{pmatrix}a&b\\c&d\end{pmatrix}$, with $Ax=b_0$ a linear system of matching dimensions.`,
    formula: math`$$\det A=ad-bc,\qquad A^{-1}=\frac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}\quad(\det A\ne0).$$
Each product entry is the corresponding row of the left matrix dotted with the corresponding column of the right matrix.`,
    steps: ['Keep the multiplication order and check the dimensions.', 'Test the determinant before attempting an inverse.', 'Apply the inverse to the right-hand side or row-reduce the augmented matrix.'],
    example: math`For $A=\begin{pmatrix}3&-2\\1&1\end{pmatrix}$, the determinant is $3-(-2)=5$. The adjugate is $\begin{pmatrix}1&2\\-1&3\end{pmatrix}$.

For $Ax=(7,-1)^T$, multiply by the inverse to obtain $x=(1,-2)^T$. Multiplying $A$ by this vector yields $(7,-1)^T$.`,
    mistakes: ['Dropping the subtraction when the off-diagonal product is negative.', 'Swapping the off-diagonal entries instead of negating them.'],
    verify: math`Check $AA^{-1}=I$ for an inverse and $Ax=b_0$ for a solve.`,
    kazakh: 'Анықтауыш — determinant. Кері матрица — inverse matrix.',
    problemIds: ['M001', 'M003', 'M005'],
  },
  {
    id: 'eigendata', title: 'Eigenvalues and eigenvectors', topic: 'matrices', subtopic: 'eigendata',
    source: 'Boyce §7.3',
    recognize: 'You need eigenvalues, eigenvectors, or a criterion for linear independence of vector columns.',
    standard: math`$Av=\lambda v$ with $v\ne0$.`,
    formula: math`$$p_A(\lambda)=\det(\lambda I-A),\qquad p_A(\lambda)=\lambda^2-\operatorname{tr}(A)\lambda+\det A\quad(2\times2).$$
An eigenvector lies in $\ker(A-\lambda I)$. A square matrix with the candidate vectors as columns has independent columns exactly when its determinant is nonzero.`,
    steps: ['Compute and factor the characteristic polynomial without dropping the off-diagonal product.', 'Substitute each eigenvalue and row-reduce the shifted matrix.', 'Choose nonzero eigenvectors and use pivots or a determinant to establish any required independence.'],
    example: math`For $A=\begin{pmatrix}4&-2\\1&1\end{pmatrix}$, the trace is $5$ and the determinant is $6$. The polynomial factors as $(\lambda-2)(\lambda-3)$.

Solving $(A-2I)v=0$ gives $v_1=(1,1)^T$, and $(A-3I)v=0$ gives $v_2=(2,1)^T$. Their column determinant is $-1$.`,
    mistakes: ['Setting the shifted matrix equal to the eigenvector rather than solving its nullspace.', 'Reporting the zero vector as an eigenvector.', 'Reversing the sign of the trace term.'],
    verify: math`For a $2\times2$ matrix check the eigenvalue sum and product, then compute $Av-\lambda v$ for each vector.`,
    kazakh: 'Меншікті мән — eigenvalue. Меншікті вектор — eigenvector.',
    problemIds: ['M006', 'M008', 'M010'],
  },
  {
    id: 'system-theory', title: 'Linear systems and initial-value theory', topic: 'systems', subtopic: 'system-theory',
    source: 'Boyce §7.4 · Zill §8.1',
    recognize: 'A collection of first-order equations is linear in all the dependent variables and can be represented by coefficient rows.',
    standard: math`$X'=A(t)X+F(t),\quad X(t_0)=X_0$.`,
    formula: math`If all entries of $A,F$ are continuous on an interval through $t_0$, the IVP has a unique solution throughout the interval. For $F=0$, the homogeneous solution space has dimension $n$. The sum of one particular solution and any homogeneous solution solves the full system.`,
    steps: ['Read each equation as a matrix row and collect the independent forcing terms.', 'Find a common interval of coefficient and forcing continuity.', 'Check each solution column against the original system and apply the initial vector.'],
    example: math`For $x'=tx$, $y'=-y$, we have $A(t)=\operatorname{diag}(t,-1)$ and $F=0$. All coefficients are continuous on $\mathbb R$.

With $X(0)=(2,-3)^T$, integration gives $X(t)=(2e^{t^2/2},-3e^{-t})^T$. Differentiation reproduces both component equations.`,
    mistakes: ['Transposing the coefficient matrix while converting the component equations.', 'Using the initial-value theorem on an interval containing a singular coefficient.'],
    verify: math`Multiply $A(t)X(t)$ and compare component by component with $X'(t)-F(t)$.`,
    kazakh: 'Сызықтық дифференциалдық теңдеулер жүйесі — linear system of differential equations.',
    problemIds: ['M034', 'M035'],
  },
  {
    id: 'distinct', title: 'Systems with distinct real eigenvalues', topic: 'systems', subtopic: 'distinct',
    source: 'Boyce §7.5 · Zill §8.2.1',
    recognize: 'A homogeneous system has a constant matrix with distinct real eigenvalues.',
    standard: math`$X'=AX,\quad Av_j=\lambda_jv_j$.`,
    formula: math`$$X(t)=\sum_j C_je^{\lambda_j t}v_j.$$`,
    steps: ['Find the roots of the characteristic polynomial.', 'Find a nonzero vector for each root in the nullspace of the shifted matrix.', 'Use the modal columns at the initial time to solve for the constants.'],
    example: math`For $A=\begin{pmatrix}1&2\\0&3\end{pmatrix}$, the eigenpairs are $1,(1,0)^T$ and $3,(1,1)^T$. For $X(0)=(3,1)^T$, the constants are $C_1=2$, $C_2=1$.

Thus $X=2e^t(1,0)^T+e^{3t}(1,1)^T$.`,
    mistakes: ['Assigning a vector to the wrong eigenvalue in an exponential.', 'Setting coefficients equal to the components of the initial vector without solving for them in the eigenbasis.'],
    verify: math`Check $Av_j=\lambda_jv_j$ for each mode and $X(t_0)=X_0$ for the sum.`,
    kazakh: 'Әртүрлі нақты меншікті мәндер — distinct real eigenvalues.',
    problemIds: ['M011', 'M014', 'M018'],
  },
  {
    id: 'complex', title: 'Systems with complex eigenvalues', topic: 'systems', subtopic: 'complex',
    source: 'Boyce §7.6 · Zill §8.2.3',
    recognize: 'A real constant coefficient matrix has an eigenvalue with a nonzero imaginary part.',
    standard: math`$X'=AX,\quad \lambda=\alpha+i\beta,\quad v=p+iq,\quad \beta>0$.`,
    formula: math`$$\begin{aligned}
    X_1&=e^{\alpha t}(p\cos\beta t-q\sin\beta t),\\
    X_2&=e^{\alpha t}(p\sin\beta t+q\cos\beta t).
    \end{aligned}$$`,
    steps: ['Solve the complex eigenspace equation for one member of the conjugate pair.', 'Write the eigenvector as real part plus imaginary part times the imaginary unit.', 'Multiply the complex exponential by the eigenvector and separate real and imaginary parts.'],
    example: math`For $A=\begin{pmatrix}1&-2\\2&1\end{pmatrix}$, the eigenvalue $1+2i$ has $v=(1,-i)^T$. The real pair is $e^t(\cos2t,\sin2t)^T$ and $e^t(\sin2t,-\cos2t)^T$.

At $t=0$ the columns are $(1,0)^T$ and $(0,-1)^T$, so they are independent.`,
    mistakes: [math`Missing the factor $i^2=-1$ in the real part of the product.`, 'Pairing an eigenvector with the conjugate eigenvalue without also conjugating the vector.'],
    verify: math`Check $Av=\lambda v$, then differentiate each real column and compare it with its matrix product.`,
    kazakh: 'Комплекс меншікті вектор — complex eigenvector.',
    problemIds: ['M019', 'M023', 'M026'],
  },
  {
    id: 'repeated', title: 'Repeated eigenvalues and generalized eigenvectors', topic: 'systems', subtopic: 'repeated',
    source: 'Boyce §7.8 · Zill §8.2.2',
    recognize: 'An eigenvalue is repeated. Compare its multiplicity with the dimension of its eigenspace.',
    standard: math`$(A-\lambda I)v=0,\qquad (A-\lambda I)w=v$ for a length-two chain.`,
    formula: math`$$X_1=e^{\lambda t}v,\qquad X_2=e^{\lambda t}(tv+w).$$
With enough independent eigenvectors, use ordinary exponential modes. For a length-three chain with $(A-\lambda I)z=w$, add $e^{\lambda t}(z+tw+t^2v/2)$.`,
    steps: ['Find the eigenspace and count independent eigenvectors.', 'If the eigenspace is deficient, build or check a consistent generalized eigenvector chain.', 'Form the polynomial-exponential modes and fit the initial vector.'],
    example: math`For $A=\begin{pmatrix}2&-3\\0&2\end{pmatrix}$, take $v=(1,0)^T$ and solve $(A-2I)w=v$. This gives one choice $w=(0,-1/3)^T$.

An independent pair is $e^{2t}(1,0)^T$ and $e^{2t}(t,-1/3)^T$. For $X(0)=(1,-2/3)^T$, take coefficients $1$ and $2$.`,
    mistakes: ['Reversing the chain equation to put the generalized eigenvector on the right.', 'Dropping the factor of the eigenvector from the solution involving time.'],
    verify: math`Check both chain equations, the column determinant and $\Phi'=A\Phi$.`,
    kazakh: 'Жалпыланған меншікті вектор — generalized eigenvector.',
    problemIds: ['M027', 'M030', 'M033'],
  },
  {
    id: 'fundamental-matrix', title: 'Fundamental and principal matrices', topic: 'fundamental', subtopic: 'fundamental-matrix',
    source: 'Boyce §7.7',
    recognize: 'You have independent solution columns and want a matrix representation that propagates any initial vector.',
    standard: math`$\Phi'=A(t)\Phi$ and $\det\Phi(t_0)\ne0$.`,
    formula: math`$$\Psi(t,t_0)=\Phi(t)\Phi(t_0)^{-1},\qquad X(t)=\Psi(t,t_0)X_0.$$
Here $\Psi(t_0,t_0)=I$ and the determinant of $\Phi$ satisfies $(\det\Phi)'=\operatorname{tr}(A)\det\Phi$.`,
    steps: ['Place the independent solutions in the matrix columns.', 'Evaluate and invert the fundamental matrix at the initial time.', 'Right-multiply by the constant inverse to normalize, then apply the initial vector.'],
    example: math`For $A(t)=\operatorname{diag}(2t,-1)$, a fundamental matrix is $\Phi(t)=\operatorname{diag}(e^{t^2},e^{-t})$. At $t_0=1$, the principal matrix is $\Psi(t,1)=\operatorname{diag}(e^{t^2-1},e^{1-t})$.

For $X(1)=(2,-1)^T$, we obtain $X(t)=(2e^{t^2-1},-e^{1-t})^T$.`,
    mistakes: ['Putting the constant inverse on the left of a fundamental matrix.', 'Calling an arbitrary fundamental matrix principal without checking its value at the initial time.'],
    verify: math`Check $\Phi'=A\Phi$, $\det\Phi(t_0)\ne0$, and $\Psi(t_0,t_0)=I$.`,
    kazakh: 'Фундаменталдық матрица — fundamental matrix. Бірлік матрица — identity matrix.',
    problemIds: ['M036', 'M038', 'M041'],
  },
  {
    id: 'system-undetermined', title: 'Undetermined coefficients for systems', topic: 'fundamental', subtopic: 'system-undetermined',
    source: 'Boyce §7.9 · Zill §8.3.1',
    recognize: 'A constant matrix system has forcing built from polynomials, exponentials or sines and cosines.',
    standard: math`$X'=AX+F(t)$ with constant $A$.`,
    formula: math`For $F=e^{at}Q_m(t)$, write $X_p=e^{at}U(t)$ to obtain $U'=(A-aI)U+Q_m$. With $A-aI$ invertible, take $U$ of degree at most $m$. In a resonant case, allow higher powers and retain the lower-degree terms needed to satisfy every component. For trigonometric forcing, use a complex shift or paired real vector coefficients.`,
    steps: ['Find the homogeneous solution.', 'Choose a vector trial, with separate coefficients in all components and any companion terms.', 'Substitute and match coefficients. If resonance makes the coefficient equations inconsistent, extend the trial or use system variation of parameters.'],
    example: math`Take $A=\begin{pmatrix}1&2\\0&3\end{pmatrix}$ and $F=(3,3)^T$. Try a constant vector $X_p=(a,b)^T$.

Then $0=AX_p+F$ gives $3b+3=0$ and $a+2b+3=0$, so $X_p=(-1,-1)^T$. Add the two homogeneous eigenmodes to obtain the general solution.

For a resonant case, take $A=\operatorname{diag}(2,-1)$ and $F=e^{2t}(1,1)^T$. Use $X_p=e^{2t}(at,b)^T$. Matching $X_p'-AX_p=F$ gives $a=1$ and $3b=1$. The second component needs a constant polynomial because that component does not resonate.`,
    mistakes: ['Solving $AX_p=F$ for a constant particular vector instead of $AX_p=-F$.', 'Choosing a single scalar trial coefficient for the entire forcing vector.', 'Discarding lower-degree terms across the entire vector when only some components resonate.'],
    verify: math`Compute $X_p'-AX_p$ and check each forcing component.`,
    kazakh: 'Жүйелерге арналған анықталмаған коэффициенттер әдісі — undetermined coefficients for systems.',
    problemIds: ['M049', 'M052', 'M055'],
  },
  {
    id: 'system-variation', title: 'Variation of parameters for systems', topic: 'fundamental', subtopic: 'system-variation',
    source: 'Boyce §7.9 · Zill §8.3.2',
    recognize: 'A forced linear system has a known invertible homogeneous fundamental matrix.',
    standard: math`$X'=A(t)X+F(t),\quad X(t_0)=X_0$, with $\Phi'=A\Phi$.`,
    formula: math`$$X(t)=\Phi(t)\left[\Phi(t_0)^{-1}X_0+\int_{t_0}^{t}\Phi(s)^{-1}F(s)\,ds\right].$$`,
    steps: [math`Write $X=\Phi u$ and cancel $\Phi'u=A\Phi u$.`, math`Solve $\Phi u'=F$ and integrate with a definite lower limit at the initial time.`, 'Add the transformed initial vector and multiply by the fundamental matrix at the current time.'],
    example: math`For $A=\begin{pmatrix}1&-2\\0&-1\end{pmatrix}$, $F=(0,e^{-t})^T$ and $X(0)=(1,0)^T$, use $\Phi=\begin{pmatrix}e^t&e^{-t}\\0&e^{-t}\end{pmatrix}$. Then $\Phi^{-1}F=(-e^{-2t},1)^T$.

Integrating from $0$ to $t$ gives $((e^{-2t}-1)/2,t)^T$. Adding $\Phi(0)^{-1}X_0=(1,0)^T$ and multiplying by $\Phi$ gives
$$X=\begin{pmatrix}(e^t+e^{-t})/2+te^{-t}\\te^{-t}\end{pmatrix}.$$`,
    mistakes: ['Using the fundamental matrix instead of its inverse inside the integral.', 'Reversing the order of the matrix and vector factors.', 'Forgetting to transform the initial vector for a nonprincipal fundamental matrix.'],
    verify: math`Check the homogeneous matrix equation, substitute into $X'=AX+F$ and evaluate at the initial time.`,
    kazakh: 'Жүйелер үшін параметрлер вариациясы — variation of parameters for systems.',
    problemIds: ['M042', 'M045', 'M048'],
  },
]
