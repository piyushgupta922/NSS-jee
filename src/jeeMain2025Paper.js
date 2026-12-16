const sectionDefinitions = [
  { name: 'Mathematics - Section A (MCQ)', subject: 'Mathematics', type: 'mcq', firstQuestion: 1, count: 20 },
  { name: 'Mathematics - Section B (Numerical)', subject: 'Mathematics', type: 'numeric', firstQuestion: 21, count: 5 },
  { name: 'Physics - Section A (MCQ)', subject: 'Physics', type: 'mcq', firstQuestion: 26, count: 20 },
  { name: 'Physics - Section B (Numerical)', subject: 'Physics', type: 'numeric', firstQuestion: 46, count: 5 },
  { name: 'Chemistry - Section A (MCQ)', subject: 'Chemistry', type: 'mcq', firstQuestion: 51, count: 20 },
  { name: 'Chemistry - Section B (Numerical)', subject: 'Chemistry', type: 'numeric', firstQuestion: 71, count: 5 },
]

// Transcribed from the English version of the supplied NTA paper.
// Keep question content as text/data; never render PDF crops as the question.
const typedQuestions = {
  1: {
    text: 'Let A = {−2, −1, 0, 1, 2, 3}. Let R be a relation on A defined by xRy if and only if y = max{x, 1}. Let l be the number of elements in R. Let m and n be the minimum numbers of elements required to be added to R to make it reflexive and symmetric, respectively. Then l + m + n is equal to',
    options: ['11', '12', '13', '14'], acceptedOptionIndexes: [1],
  },
  2: {
    text: 'If the domain of f(x) = log₇(1 − log₄(x² − 9x + 18)) is (α, β) ∪ (γ, δ), then α + β + γ + δ is equal to',
    options: ['15', '16', '17', '18'], acceptedOptionIndexes: [3],
  },
  3: {
    text: 'Let f be a function such that f(x) + 3f(24/x) = 4x, x ≠ 0. Then f(3) + f(8) is equal to',
    options: ['10', '11', '12', '13'], acceptedOptionIndexes: [1],
  },
  4: {
    text: 'Let the equation x(x + 2)(12 − k) = 2 have equal roots. Then the distance of the point (k, k/2) from the line 3x + 4y + 5 = 0 is',
    options: ['5√3', '12', '15', '15√5'], acceptedOptionIndexes: [2],
  },
  5: {
    text: 'If z₁, z₂, z₃ ∈ ℂ are the vertices of an equilateral triangle whose centroid is z₀, then Σₖ₌₁³ (zₖ − z₀)² is equal to',
    options: ['1', '0', 'i', '−i'], acceptedOptionIndexes: [1],
  },
  6: {
    text: 'The sum 1 + (1 + 3)/2! + (1 + 3 + 5)/3! + (1 + 3 + 5 + 7)/4! + … to infinitely many terms is equal to',
    options: ['4e', '2e', '6e', '3e'], acceptedOptionIndexes: [1],
  },
  7: {
    text: 'Line L₁ of slope 2 and line L₂ of slope 1/2 intersect at the origin O. In the first quadrant, P₁, P₂, …, P₁₂ are 12 points on L₁ and Q₁, Q₂, …, Q₉ are 9 points on L₂. The total number of triangles that can be formed having vertices at three of the 22 points O, P₁, …, P₁₂, Q₁, …, Q₉ is',
    options: ['1026', '1080', '1134', '1188'], acceptedOptionIndexes: [2],
  },
  8: {
    text: 'If the probability that the random variable X takes the value x is P(X = x) = k(x + 1)3⁻ˣ, x = 0, 1, 2, 3, …, where k is a constant, then P(X ≥ 3) is equal to',
    options: ['7/27', '8/27', '4/9', '1/9'], acceptedOptionIndexes: [3],
  },
  9: {
    text: 'The mean and variance of five observations x₁ = 1, x₂ = 3, x₃ = a, x₄ = 7 and x₅ = b, where a > b, are 5 and 10, respectively. The variance of the observations n + xₙ, n = 1, 2, …, 5, is',
    options: ['16', '16.4', '17', '17.4'], acceptedOptionIndexes: [0],
  },
  10: {
    text: 'Consider the lines x(3λ + 1) + y(7λ + 2) = 17λ + 5, where λ is a parameter, all passing through a point P. One of these lines L is farthest from the origin. If the distance of L from the point (3, 6) is d, then d² is',
    options: ['20', '10', '30', '15'], acceptedOptionIndexes: [0],
  },
  11: {
    text: 'If the four distinct points (4, 6), (−1, 5), (0, 0) and (k, 3k) lie on a circle of radius r, then 10k + r² is equal to',
    options: ['32', '33', '34', '35'], acceptedOptionIndexes: [3],
  },
  12: {
    text: 'Let C be the circle of minimum area enclosing the ellipse E: x²/a² + y²/b² = 1, with eccentricity 1/2 and foci (±2, 0). Let PQR be a variable triangle whose vertex P is on C and whose side QR, of length 2a, is parallel to the major axis of E and contains the point where E intersects the negative y-axis. The maximum area of triangle PQR is',
    options: ['8(2 + √3)', '8(3 + √2)', '6(2 + √3)', '6(3 + √2)'], acceptedOptionIndexes: [0],
  },
  13: {
    text: 'The number of solutions of (4 − √3) sin x − 2√3 cos²x = −4/(1 + √3), for x ∈ [−2π, 5π/2], is',
    options: ['5', '6', '3', '4'], acceptedOptionIndexes: [0],
  },
  14: {
    text: 'Each of the angles β and γ that a given line makes with the positive y- and z-axes, respectively, is half of the angle that this line makes with the positive x-axis. The sum of all possible values of β is',
    options: ['π', '3π/2', '3π/4', 'π/2'], acceptedOptionIndexes: [2],
  },
  15: {
    text: 'The distance of the point (7, 10, 11) from the line (x − 4)/1 = (y − 4)/0 = (z − 2)/3, along the line (x − 9)/2 = (y − 13)/3 = (z − 17)/6, is',
    options: ['12', '14', '16', '18'], acceptedOptionIndexes: [1],
  },
  16: {
    text: 'Let f: ℝ → ℝ be defined by f(x) = ||x + 2| − 2|x||. If m is the number of local minima and n is the number of local maxima of f, then m + n is',
    options: ['5', '2', '3', '4'], acceptedOptionIndexes: [2],
  },
  17: {
    text: 'The shortest distance between the curves y² = 8x and x² + y² + 12y + 35 = 0 is',
    options: ['2√2 − 1', '2√3 − 1', '3√2 − 1', '√2'], acceptedOptionIndexes: [0],
  },
  18: {
    text: 'The integral ∫₀^(π/2) [8x/(4 cos²x + sin²x)] dx is equal to',
    options: ['π²', '3π²/2', '2π²', '4π²'], acceptedOptionIndexes: [2],
  },
  19: {
    text: 'The area of the region {(x, y): |x − y| ≤ y ≤ 4√x} is',
    options: ['512/3', '1024/3', '2048/3', '512'], acceptedOptionIndexes: [1],
  },
  20: {
    text: 'Let y = y(x) be the solution of dy/dx + 3(tan²x)y + 3y = sec²x, with y(0) = 1/3 + e³. Then y(π/4) is',
    options: ['2/3 + e³', '4/3 + e³', '2/3', '4/3'], acceptedOptionIndexes: [3],
  },
  21: {
    text: 'Let (1 + x + x²)¹⁰ = a₀ + a₁x + a₂x² + … + a₂₀x²⁰. If (a₁ + a₃ + a₅ + … + a₁₉) − 11a₂ = 121k, find k.',
    correctValue: '239',
  },
  22: {
    text: 'Let I be the identity matrix of order 3 × 3 and A = [[λ, 2, 3], [4, 5, 6], [7, −1, 2]], with |A| = −1. Let B be the inverse of adj(A · adj(A²)). Find |λB + I|.',
    correctValues: ['38', '−38'],
  },
  23: {
    text: 'If the equation of the hyperbola with foci (4, 2) and (8, 2) is 3x² − y² − αx + βy + γ = 0, find α + β + γ.',
    correctValue: '141',
  },
  24: {
    text: 'Let a = i + 2j + k, b = 3i − 3j + 3k, c = 2i − j + 2k and d be a vector such that b × d = c × d and a · d = 4. Find |a × d|².',
    correctValue: '128',
  },
  25: {
    text: 'If limₓ→₀ (tan x / x)^(1/x²) = p, find 96 logₑ p.',
    correctValue: '32',
  },
  26: {
    text: 'Match List I with List II: A. Boltzmann constant; B. Coefficient of viscosity; C. Planck’s constant; D. Thermal conductivity. I. ML²T⁻¹; II. MLT⁻³K⁻¹; III. ML²T⁻²K⁻¹; IV. ML⁻¹T⁻¹. Choose the correct matching.',
    options: ['A–III, B–IV, C–I, D–II', 'A–III, B–II, C–I, D–IV', 'A–III, B–IV, C–II, D–I', 'A–II, B–III, C–IV, D–I'], acceptedOptionIndexes: [0],
  },
  27: {
    text: 'A particle is projected with velocity u so that its horizontal range is three times the maximum height attained by it. If the horizontal range is nu²/(25g), where g is acceleration due to gravity, find n.',
    options: ['6', '12', '18', '24'], acceptedOptionIndexes: [3],
  },
  28: {
    text: 'A particle moves along the x-axis with displacement x varying with time t according to x = c₀(t² − 2) + c(t − 2)², where c₀ and c are constants of appropriate dimensions. Which statement is correct?',
    options: ['The initial velocity is 4c', 'The acceleration is 2c₀', 'The acceleration is 2c', 'The acceleration is 2(c + c₀)'], acceptedOptionIndexes: [3],
  },
  29: {
    text: 'Two blocks A and B of masses m₁ = 10 kg and m₂ = 5 kg are placed on a frictionless table. A moves at 3 m/s towards B, which is at rest. A spring of constant k = 3000 N/m is attached to B. After collision, the blocks move together with the spring in constant-compression state. Neglect the spring mass. Find the compression of the spring.',
    options: ['0.4 m', '0.3 m', '0.2 m', '0.1 m'], acceptedOptionIndexes: [3],
  },
  30: {
    text: 'Two cylindrical vessels of equal cross-sectional area 2 m² contain water up to heights 10 m and 6 m, respectively. If the vessels are connected at their bottoms, find the work done by gravity. (Density of water = 10³ kg/m³; g = 10 m/s².)',
    options: ['4 × 10⁴ J', '6 × 10⁴ J', '8 × 10⁴ J', '1 × 10⁵ J'], acceptedOptionIndexes: [2],
  },
  31: {
    text: 'A block of mass 1 kg moving along the x-axis at 10 m/s enters a rough region from x = 0.1 m to x = 1.9 m. The retarding force is Fᵣ = −kx N, where k = 10 N/m. Find the final speed as the block crosses the rough region.',
    options: ['10 m/s', '8 m/s', '6 m/s', '4 m/s'], acceptedOptionIndexes: [1],
  },
  32: {
    text: 'A solid steel ball of diameter 3.6 mm acquires terminal velocity 2.45 × 10⁻² m/s while falling under gravity through an oil of density 925 kg/m³. Take density of steel as 7825 kg/m³ and g = 9.8 m/s². The viscosity of the oil in SI units is',
    options: ['1.68 Pa·s', '1.99 Pa·s', '2.18 Pa·s', '2.38 Pa·s'], acceptedOptionIndexes: [1],
  },
  33: {
    text: 'An ideal gas is initially at pressure P₀ and volume V₀. It is isothermally expanded to four times its initial volume, then isobarically compressed to its original volume. Finally, it is cooled isochorically to its initial state. The amount of heat exchanged in this process is',
    options: ['P₀V₀(2 ln 2 − 0.75)', 'P₀V₀(ln 2 − 0.75)', 'P₀V₀(2 ln 2 − 0.25)', 'P₀V₀(ln 2 − 0.25)'], acceptedOptionIndexes: [0],
  },
  34: {
    text: 'The pressure of an ideal gas contained in a closed vessel increases by 0.4% when heated by 1°C. Its initial temperature must be',
    options: ['250°C', '2500 K', '25°C', '250 K'], acceptedOptionIndexes: [3],
  },
  35: {
    text: 'In a resonance experiment, two air columns closed at one end, of lengths 100 cm and 120 cm, give 15 beats per second when each sounds in its fundamental mode. The velocity of sound in air is',
    options: ['360 m/s', '340 m/s', '335 m/s', '370 m/s'], acceptedOptionIndexes: [0],
  },
  36: {
    text: 'A magnetic dipole experiences a torque of 80√3 N·m in a uniform magnetic field when its dipole moment makes an angle of 60° with the field. The potential energy of the dipole is',
    options: ['80 J', '−80 J', '−40√3 J', '−60 J'], acceptedOptionIndexes: [1],
  },
  37: {
    text: 'An electric bulb rated 100 W–220 V is connected to an AC source of RMS voltage 220 V. The peak value of current through the bulb is',
    options: ['0.45 A', '0.32 A', '0.64 A', '2.2 A'], acceptedOptionIndexes: [0],
  },
  38: {
    text: 'A 100 pF capacitor is charged to 60 V using a battery, and the battery is removed. A second uncharged capacitor is connected to the first in parallel. If the final voltage across the second capacitor is 20 V, its capacitance is',
    options: ['100 pF', '200 pF', '600 pF', '400 pF'], acceptedOptionIndexes: [1],
  },
  39: {
    text: 'A motor operating on 100 V draws a current of 1 A. If the efficiency of the motor is 91.6%, the loss of power in units of cal/s is',
    options: ['6.2', '8.4', '4', '2'], acceptedOptionIndexes: [3],
  },
  40: {
    text: 'Assertion A: If oxygen ion O²⁻ and hydrogen ion H⁺ enter a magnetic field normally with equal momentum, the path of O²⁻ has a smaller curvature than that of H⁺. Reason R: A proton with the same linear momentum as an electron forms a path of smaller radius of curvature on entering a uniform magnetic field perpendicularly. Choose the correct assertion–reason option.',
    options: ['Both A and R are true, and R is the correct explanation of A', 'Both A and R are true, but R is not the correct explanation of A', 'A is true but R is false', 'A is false but R is true'], acceptedOptionIndexes: [2],
  },
  41: {
    text: 'Two monochromatic light beams have intensities in the ratio 1:9. In an interference pattern obtained by these beams, the ratio of maximum to minimum intensity is',
    options: ['4:1', '3:1', '8:1', '9:1'], acceptedOptionIndexes: [0],
  },
  42: {
    text: 'Monochromatic light of frequency 5 × 10¹⁴ Hz travelling through air is incident on a medium of refractive index 2. The wavelength of the refracted light is',
    options: ['300 nm', '400 nm', '500 nm', '600 nm'], acceptedOptionIndexes: [0],
  },
  43: {
    text: 'In Young’s double-slit interference experiment, the width of one slit is half that of the other slit. The ratio of maximum to minimum intensity in the interference pattern is',
    options: ['3:1', '(3 + 2√2):(3 − 2√2)', '(2√2 + 1):(2√2 − 1)', '9:1'], acceptedOptionIndexes: [1],
  },
  44: {
    text: 'Assertion A: The Bohr model is applicable to hydrogen and hydrogen-like atoms only. Reason R: The formulation of the Bohr model does not include repulsive force between electrons. Choose the correct assertion–reason option.',
    options: ['Both A and R are true, and R is the correct explanation of A', 'Both A and R are true, but R is not the correct explanation of A', 'A is true but R is false', 'A is false but R is true'], acceptedOptionIndexes: [0],
  },
  45: {
    text: 'The circuit has inputs A and B connected to an OR gate, whose output and input A are connected to an AND gate producing C. Choose the truth table for C.',
    options: ['A,B,C: 0,0,0; 0,1,0; 1,0,1; 1,1,1', 'A,B,C: 0,0,0; 1,0,0; 0,1,0; 1,1,1', 'A,B,C: 0,0,1; 0,1,0; 1,0,0; 1,1,0', 'A,B,C: 0,0,1; 1,0,0; 0,1,0; 1,1,0'], acceptedOptionIndexes: [0],
  },
  46: {
    text: 'A physical quantity C is related to four other quantities by C = pq²/(r³√s). The percentage errors in p, q, r and s are 1%, 2%, 3% and 2%, respectively. Find the percentage error in C.',
    correctValue: '15',
  },
  47: {
    text: 'The excess pressure inside soap bubble A in air is half the excess pressure inside soap bubble B. If the volume of bubble A is n times the volume of bubble B, find n.',
    correctValue: '8',
  },
  48: {
    text: 'Two cells of emfs 1 V and 2 V and internal resistances 2 Ω and 1 Ω, respectively, are connected in series with an external resistance of 6 Ω. The total current is I₁. The same cells are then connected in parallel to the same external resistance, giving current I₂. If I₁/I₂ = x/3, find x.',
    correctValue: '4',
  },
  49: {
    text: 'Light from a point source in air falls on a spherical glass surface of refractive index 1.5 and radius of curvature 50 cm. The image is formed at a distance of 200 cm from the glass surface inside the glass. Find the magnitude of the distance of the light source from the glass surface in metres.',
    correctValue: '4',
  },
  50: {
    text: 'An electron in a hydrogen atom initially in the fourth excited state makes a transition to the nth energy state by emitting a photon of energy 2.86 eV. Find the integer n.',
    correctValue: '2',
  },
  51: {
    text: 'The mass of magnesium required to produce 220 mL of hydrogen gas at STP on reaction with excess dilute HCl is (molar mass of Mg = 24 g mol⁻¹).',
    options: ['0.24 mg', '236 mg', '235.7 g', '2.444 g'], acceptedOptionIndexes: [1],
  },
  52: {
    text: 'For electrons in 2s and 2p orbitals, the orbital angular momentum values, respectively, are',
    options: ['0 and √2 h/(2π)', 'h/(2π) and √2 h/(2π)', '√2 h/(2π) and 0', '0 and √6 h/(2π)'], acceptedOptionIndexes: [0],
  },
  53: {
    text: 'Statement I: When a system containing ice in equilibrium with liquid water is heated, heat is absorbed and the temperature does not change until all the ice melts. Statement II: At the melting point of ice, heat is absorbed to overcome intermolecular forces of attraction, while the kinetic energy of water molecules does not increase. Choose the correct statement combination.',
    options: ['Both Statement I and Statement II are true', 'Both Statement I and Statement II are false', 'Statement I is true but Statement II is false', 'Statement I is false but Statement II is true'], acceptedOptionIndexes: [0],
  },
  54: {
    text: '10 mL of 2 M NaOH is added to 20 mL of 1 M HCl. Then 10 mL of this mixture is poured into a 100 mL volumetric flask containing 2 moles of HCl and the volume is made up to the mark with distilled water. The solution in the flask is',
    options: ['20 M HCl solution', '10 M HCl solution', 'Neutral solution', '0.2 M NaCl solution'], acceptedOptionIndexes: [0],
  },
  55: {
    text: 'A 40 mL mixture of CH₃COOH and HCl (aqueous solution) is titrated against 0.1 M NaOH conductometrically. The graph shows conductance versus volume of NaOH, with points B and C at 2.0 mL and 5.0 mL, respectively. Which statement is correct?',
    options: ['CH₃COOH is neutralised first, followed by HCl', 'The concentration of HCl in the original mixture is 0.005 M', 'The concentration of CH₃COOH in the original mixture is 0.005 M', 'Point C indicates complete neutralisation of HCl'], acceptedOptionIndexes: [1],
  },
  56: {
    text: 'The standard cell potential of a fuel cell based on oxidation of methanol in air is 1.21 V. The standard half-cell reduction potential for O₂/H₂O is 1.229 V. Choose the correct statement.',
    options: ['Oxygen is formed at the anode', 'Reduction of methanol takes place at the cathode', 'The standard half-cell reduction potential for CO₂/CH₃OH is 19 mV', 'Reactants are fed all at once to each electrode'], acceptedOptionIndexes: [2],
  },
  57: {
    text: 'Consider the following statements about the temperature dependence of rate constants. A. The Arrhenius equation holds true only for an elementary homogeneous reaction. B. The unit of A is the same as that of k in the Arrhenius equation. C. At a given temperature, a low activation energy means a fast reaction. D. A and Eₐ in the Arrhenius equation depend on temperature. E. When Eₐ ≫ RT, A and Eₐ become interdependent. Identify the correct statements.',
    options: ['A and B only', 'B and C only', 'A, C and D only', 'B, D and E only'], acceptedOptionIndexes: [1],
  },
  58: {
    text: 'Statement I: Wet cotton clothes made of cellulose-based carbohydrate take comparatively longer to dry than wet nylon polymer-based clothes. Statement II: Intermolecular hydrogen bonding with water molecules is greater in nylon-based clothes than in cotton clothes. Choose the correct statement combination.',
    options: ['Both Statement I and Statement II are true', 'Both Statement I and Statement II are false', 'Statement I is true but Statement II is false', 'Statement I is false but Statement II is true'], acceptedOptionIndexes: [2],
  },
  59: {
    text: 'Match List I (family) with List II (element symbol): A. Pnictogen (group 15); B. Chalcogen; C. Halogen; D. Noble gas. I. Ts; II. Og; III. Lv; IV. Mc. Choose the correct matching.',
    options: ['A–IV, B–I, C–II, D–III', 'A–IV, B–III, C–I, D–II', 'A–II, B–III, C–IV, D–I', 'A–III, B–I, C–IV, D–II'], acceptedOptionIndexes: [1],
  },
  60: {
    text: 'Consider the following orders for elements Tl, In, Ga, Al and B: A. Atomic radius: B < Al < Ga < In < Tl. B. Electronegativity: Al < Ga < In < Tl < B. C. Density: Tl < In < Ga < Al < B. D. First ionisation energy: In < Al < Ga < Tl < B. The correct orders are',
    options: ['A and C only', 'B and D only', 'A and B only', 'C and D only'], acceptedOptionIndexes: [1],
  },
  61: {
    text: 'Statement I: CrO₃ is a stronger oxidising agent than MoO₃. Statement II: Cr(VI) is more stable than Mo(VI). Choose the correct statement combination.',
    options: ['Both Statement I and Statement II are true', 'Both Statement I and Statement II are false', 'Statement I is true but Statement II is false', 'Statement I is false but Statement II is true'], acceptedOptionIndexes: [2],
  },
  62: {
    text: 'Identify the diamagnetic octahedral complex ions from: A. [Mn(CN)₆]³⁻; B. [Co(NH₃)₆]³⁺; C. [Fe(CN)₆]⁴⁻; D. [Co(H₂O)₃F₃].',
    options: ['B and C only', 'B and D only', 'A and D only', 'A and C only'], acceptedOptionIndexes: [1],
  },
  63: {
    text: 'Which of the following compounds should not be used as primary standards in titrimetric analysis? A. Na₂Cr₂O₇; B. Oxalic acid; C. NaOH; D. FeSO₄·6H₂O; E. Sodium tetraborate.',
    options: ['A, C and D only', 'C, D and E only', 'B and D only', 'D and E only'], acceptedOptionIndexes: [0],
  },
  64: {
    text: 'In the Dumas method for estimation of nitrogen, 0.4 g of an organic compound gives 60 mL of nitrogen collected at 300 K and 715 mm Hg pressure. Aqueous tension at 300 K is 15 mm Hg. The percentage composition of nitrogen in the compound is',
    options: ['17.46%', '15.71%', '20.95%', '7.85%'], acceptedOptionIndexes: [1],
  },
  65: {
    text: 'Statement I: Hyperconjugation is not a permanent effect. Statement II: In general, a greater number of alkyl groups attached to a positively charged carbon atom gives greater hyperconjugative interaction and stabilisation of the cation. Choose the correct statement combination.',
    options: ['Both Statement I and Statement II are true', 'Both Statement I and Statement II are false', 'Statement I is true but Statement II is false', 'Statement I is false but Statement II is true'], acceptedOptionIndexes: [0],
  },
  66: {
    text: 'Choose the correct IUPAC name of the benzoic acid derivative shown, bearing nitro, hydroxy and bromo substituents at the indicated ring positions.',
    options: ['2-Hydroxy-3-bromo-5-nitrobenzoic acid', '5-Nitro-3-bromo-2-hydroxybenzoic acid', '3-Bromo-4-hydroxy-1-nitrobenzoic acid', '3-Bromo-2-hydroxy-5-nitrobenzoic acid'], acceptedOptionIndexes: [3],
  },
  67: {
    text: 'Bromobenzene is first treated with SO₃/H₂SO₄ and the major product A is then treated with Br₂/Fe to give major product B. Identify A and B.',
    options: ['A: ortho-bromobenzenesulfonic acid; B: 2,6-dibromobenzenesulfonic acid', 'A: ortho-bromobenzenesulfonic acid; B: 2,5-dibromobenzenesulfonic acid', 'A: para-bromobenzenesulfonic acid; B: 2,4-dibromobenzenesulfonic acid with the additional Br adjacent to SO₃H', 'A: para-bromobenzenesulfonic acid; B: 2,4-dibromobenzenesulfonic acid with the additional Br ortho to the original Br'], acceptedOptionIndexes: [3],
  },
  68: {
    text: 'The major product P formed when Ph–CO–CHO is heated with KOH is',
    options: ['Ph–CH(OH)–CH₂OH', 'Ph–CH(OH)–COO⁻ K⁺', 'Ph–CO–CH₂OH', 'Ph–CO–COO⁻ K⁺'], acceptedOptionIndexes: [1],
  },
  69: {
    text: 'Which reaction sequence gives predominantly 3,4,5-tribromoaniline?',
    options: ['Aniline treated directly with Br₂/water', 'Nitrobenzene treated with Br₂/acetic acid, then Sn/HCl', 'p-Nitroaniline treated with excess Br₂/acetic acid, then NaNO₂/HCl/CuBr, then Sn/HCl', 'Benzene treated with Br₂/AlBr₃, then NH₃'], acceptedOptionIndexes: [2],
  },
  70: {
    text: 'Fat-soluble vitamins among the following are: A. Vitamin B₁; B. Vitamin C; C. Vitamin E; D. Vitamin B₁₂; E. Vitamin K.',
    options: ['A and B only', 'B and C only', 'C and E only', 'C and D only'], acceptedOptionIndexes: [2],
  },
  71: {
    text: 'A perfect gas (0.1 mol) with Cᵥ = 1.50R, independent of temperature, undergoes the reversible transformation shown in the P–V diagram from point 1 to point 4: (1000 cm³, 1 atm) → (1000 cm³, 3 atm) → (2000 cm³, 3 atm) → (2000 cm³, 1 atm). Given R = 0.082 L atm K⁻¹ mol⁻¹, find the total work done in joules (nearest integer).',
    correctValue: '304',
  },
  72: {
    text: 'A sample of n-octane (1.14 g) is completely burnt in excess oxygen in a bomb calorimeter of heat capacity 5 kJ K⁻¹. The temperature of the calorimeter increases by 5 K. Find the magnitude of the heat of combustion of octane at constant volume in kJ mol⁻¹ (nearest integer).',
    correctValue: '2500',
  },
  73: {
    text: 'Among Sc, Mn, Co and Cu, identify the element with the highest enthalpy of atomisation. Find the spin-only magnetic moment of that element in its +2 oxidation state in BM (nearest integer).',
    correctValue: '4',
  },
  74: {
    text: 'X grams of nitrobenzene on nitration gives 4.2 g of m-dinitrobenzene. Given molar masses C = 12, H = 1, O = 16 and N = 14, find X in grams (nearest integer).',
    correctValue: '3',
  },
  75: {
    text: 'Find the total number of structural isomers possible for substituted benzene derivatives with molecular formula C₉H₁₂.',
    correctValue: '8',
  },
}

export const jeeMainSections = sectionDefinitions.map((section, sectionIndex) => ({
  ...section,
  questions: Array.from({ length: section.count }, (_, index) => {
    const number = section.firstQuestion + index
    const typed = typedQuestions[number]
    return {
      id: number,
      number: index + 1,
      type: section.type,
      subject: section.subject,
      sectionIndex,
      questionText: typed?.text ?? '',
      options: typed?.options ?? [],
      // Official NTA final key located; per-question mappings are added only after transcription review.
      acceptedOptionIndexes: typed?.acceptedOptionIndexes ?? [],
      correctValue: typed?.correctValue,
      correctValues: typed?.correctValues ?? [],
    }
  }),
}))

export const jeeMainPaper = {
  title: 'JEE Main 2025 · 3 April · Shift 2',
  durationSeconds: 3 * 60 * 60,
  totalMarks: 300,
  questionCount: 75,
  answerKeySource: 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2025/04/2025041892.pdf',
  answerKeyDate: '2025-04-18',
  sections: jeeMainSections,
}
