/**
 * Formal Unresolved Research Register & Epistemic Provenance Ledger (Sections 3 & 23)
 *
 * Maintains explicit separation between:
 *   1. source-explicit: What original sources explicitly state
 *   2. mathematical-consequence: What follows mathematically from the source
 *   3. project-proposal: What has been proposed by the project owner
 *   4. implemented: What is built and executable in this codebase
 *   5. tested: What has been independently verified in this codebase
 *   6. unresolved: What remains genuinely open — never fabricated or silently closed
 */

export const EPISTEMIC_CATEGORIES = Object.freeze({
  SOURCE_EXPLICIT: 'source-explicit',
  MATHEMATICAL: 'mathematical-consequence',
  PROPOSAL: 'project-proposal',
  IMPLEMENTED: 'implemented',
  TESTED: 'tested',
  UNRESOLVED: 'unresolved',
});

export const WORKSPACE_AUDIT_NOTE = Object.freeze({
  auditDate: '2026-12-02',
  presentInWorkspace: [
    'src/engine/iching.js',
    'src/engine/swarmEngine.js',
    'src/engine/videoRenderer.js',
    'src/engine/ontologyAddress.js',
    'src/engine/gpColor.js',
    'src/engine/morphogenesis.js',
    'src/engine/sdfMesher.js',
    'src/engine/activationSelection.js',
    'src/engine/swarmMemory.js',
    'src/engine/acceptanceTests.js',
    'public/assets/aistudio/Synthia_Swarm___Original_Architecture___Research_Archive__Before_Rewrite__0fa7f675',
  ],
  absentFromWorkspace: [
    'synthia_lean_v64.zip',
    'living.html',
    'kin_physics.js',
    'vectors.js',
    'scenes.js',
    'research/decompose.mjs',
  ],
  newlyImplementedNativeModules: [
    'src/engine/researchRegister.js',
    'src/engine/maya.js',
    'src/engine/promiseSemantics.js',
    'src/engine/knowing.js',
    'src/engine/transition.js',
    'src/engine/calculator.js',
    'src/engine/multimodalProjections.js',
  ],
  note:
    'synthia_lean_v64.zip and its standalone files (living.html, kin_physics.js, vectors.js, scenes.js, research/decompose.mjs) were not uploaded to this workspace; therefore December 2 external check counts (28/28, 303/303, 15/15, 36/27/56/95) cannot be independently claimed on missing external files. Instead, native pure-JS implementations of maya.js, knowing.js, transition.js, promiseSemantics.js, calculator.js, and multimodalProjections.js are built directly inside HexaSwarm and independently verified by this build’s executable test suite.',
});

export const UNRESOLVED_RESEARCH_REGISTER = Object.freeze([
  {
    id: 'UR-01',
    title: 'Addressing unit that carries at 100',
    status: 'unresolved',
    sourceDistinction: 'project-proposal',
    detail:
      'Existing canonical 13-slot addressing uses Base (1..5), Tone (1..6), Color (1..6), Line (1..6), Gate (1..64), and DMSA (Deg/Min/Sec/Arc). The exact ontological unit and carry rule for a base-100 sub-register has not yet been formally established.',
  },
  {
    id: 'UR-02',
    title: 'Unplaced group of two Boolean operations (2, 4, 8, and 2 families)',
    status: 'unresolved',
    sourceDistinction: 'mathematical-consequence',
    detail:
      'The 16 two-input Boolean operators partition into families of 2, 4, 8, and 2 (constants {FALSE, TRUE}, unary/projections, asymmetric/implicative 8, and parity/equivalence {XOR, XNOR}). The exact dimensional placement and role of the remaining group of 2 remains explicitly unresolved.',
  },
  {
    id: 'UR-03',
    title: 'Exact Mawangdui lower-trigram ordering details',
    status: 'unresolved',
    sourceDistinction: 'source-explicit',
    detail:
      'Richard Rutt (Zhouyi) documents the Mawangdui silk manuscript 8×8 arrangement grouped by upper trigram (Qian, Gen, Kan, Zhen, Kun, Dui, Li, Xun); subtle variants in lower-trigram presentation across manuscript reconstructions remain explicitly flagged.',
  },
  {
    id: 'UR-04',
    title: 'Relationship between the Ten Wings and the five Mawangdui commentaries',
    status: 'unresolved',
    sourceDistinction: 'source-explicit',
    detail:
      'The Mawangdui silk manuscript contains five distinct commentary texts rather than the received Ten Wings. Their structural correspondence to dimensional commentary layers is not hardcoded.',
  },
  {
    id: 'UR-05',
    title: 'Approximate stone tablet dimensions and character-grid arithmetic',
    status: 'unresolved',
    sourceDistinction: 'project-proposal',
    detail:
      'Stone classic character-grid geometry and proportional layout remain an open historical/metrological investigation without fabricated measurements.',
  },
  {
    id: 'UR-06',
    title: 'Verification of silk manuscript physical measurements',
    status: 'unresolved',
    sourceDistinction: 'source-explicit',
    detail:
      'Exact column widths, character counts, and physical dimensions of the Mawangdui silk manuscript require primary archaeological verification.',
  },
  {
    id: 'UR-07',
    title: 'Historical transmission of the Fu Xi arrangement through Shao Yong',
    status: 'unresolved',
    sourceDistinction: 'source-explicit',
    detail:
      'Fu Xi binary ordering is implemented mathematically in Being (0..63), while its historical transmission through Song-dynasty scholar Shao Yong remains a documented scholarly inquiry rather than a settled premise.',
  },
  {
    id: 'UR-08',
    title: "Teeple's Venus correction schedule",
    status: 'unresolved',
    sourceDistinction: 'source-explicit',
    detail:
      'Teeple (1931) documents the 584-day Venus synodic table (236+90+8+250) and 37,960-day grand round, plus Dresden subtraction corrections for the ~583.92-day mean synodic period. Unverified multi-century correction schedules are intentionally NOT hardcoded.',
  },
  {
    id: 'UR-09',
    title: "Exact conditions of Klein's linear feature-count computational claim",
    status: 'unresolved',
    sourceDistinction: 'source-explicit',
    detail:
      'Sheldon Klein’s ATO (`D = A XOR B XOR C`) executes in O(1) bit-parallel operations per register, while the exact linguistic/structural conditions under which full analogical disambiguation scales linearly with feature count remain under empirical study.',
  },
  {
    id: 'UR-10',
    title: 'Significance (if any) of Fibonacci 13 and 13-protofilament microtubules',
    status: 'unresolved',
    sourceDistinction: 'project-proposal',
    detail:
      'Numerical coincidence between the Tzolk’in 13-count, Fibonacci 13, and 13-protofilament microtubule geometry is logged without asserting functional equivalence.',
  },
  {
    id: 'UR-11',
    title: 'Exact native bar-and-dot hold rule',
    status: 'experimental',
    sourceDistinction: 'project-proposal',
    detail:
      'Implemented behind an explicit experimental switch (`bar-dot-hold`) alongside `none`, `fixed`, and `tzolkin` so alternative bar/dot release dynamics can be benchmarked empirically.',
  },
  {
    id: 'UR-12',
    title: 'Formal echo-selection mechanism for ties and partial provenance',
    status: 'experimental',
    sourceDistinction: 'project-proposal',
    detail:
      'Implemented in `transition.js` so two meeting causal histories produce a traceable echo via Promise Theory `+b`/`-b` overlap and preserve `unresolved` status when insufficient provenance exists. Alternative tie-breaking formulations remain open research.',
  },
  {
    id: 'UR-13',
    title: 'Relationship between address resolution, causal memory, and reverse recognition',
    status: 'experimental',
    sourceDistinction: 'mathematical-consequence',
    detail:
      'Direct coordinate resolution is O(depth) while causal reconstruction requires recorded paths/checkpoints and reverse recognition from many-to-one perceptual outputs preserves explicit ambiguity sets.',
  },
]);

export const SOURCE_REFERENCES = Object.freeze([
  {
    author: 'Mark Burgess',
    work: 'Spacetimes with Semantics (I): Notes on Theory and Formalism',
    operationalUse:
      'Scalar vs. vector promises, +b provision / -b acceptance polarity, R(A,B) binding, exterior/interior promises, containment, adjacency, causation, local observer agency, and structural semantic reading.',
  },
  {
    author: 'John E. Teeple (1931)',
    work: 'Maya Astronomy (Carnegie Institution of Washington)',
    operationalUse:
      'Three-symbol bar-dot-shell vigesimal place arithmetic, 18-uinal tun Long Count, elapsed counting, 260-day Tzolk’in (13×20) CRT cycle jumps, 405-moon eclipse table, and 584-day Venus synodic stations.',
  },
  {
    author: 'Richard Rutt',
    work: 'Zhouyi (The Book of Changes)',
    operationalUse:
      'King Wen sequence, Mawangdui upper-trigram grouping, hexagram as an occasion in time/space, synchronicity as conjunction of causal chains, and distinction between form-number and meaning-principle traditions.',
  },
  {
    author: 'Sheldon Klein',
    work: 'Analogical Transform Operator (ATO) & Boolean Feature Structures',
    operationalUse:
      'Bit-parallel XOR analogical transform D = A XOR B XOR C, Hamming popcount distance, trigram/feature correspondence, and context-dependent Klein operator.',
  },
  {
    author: 'Juxtaposition Unified Theory / PHS & Human Design Source Material',
    work: 'Five-Dimensional Fields, Singularity Birth Order & Canonical 13-Slot Chains',
    operationalUse:
      'Reading order (Movement→Evolution→Being→Design→Space) vs. Birth order (Being→Movement→Space→Design→Evolution), Tone/Color/Line/Gate/Base chains, and Space emerging from four contributing dimensions.',
  },
]);
