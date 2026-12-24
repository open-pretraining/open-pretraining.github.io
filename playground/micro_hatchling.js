/* Micro-Hatchling Live — Zero-dependency pure-JS character-level Transformer
   with exact analytical backpropagation (Float64Array), AdamW & Plain SGD.
   Architecture: causal decoder-only Transformer
     wte [V, d] + wpe [T, d]
     -> RMSNorm(rn1) -> Causal MHA (Wq, Wk, Wv, Wo, nHeads=2) + residual
     -> RMSNorm(rn2) -> MLP (W1 [d, dFF] -> tanh-GELU -> W2 [dFF, d]) + residual
     -> RMSNorm(rnF) -> lm_head [d, V] -> softmax cross-entropy loss
*/
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MicroHatchling = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SQRT_2_OVER_PI = Math.sqrt(2 / Math.PI);
  const GELU_A = 0.044715;

  const PARAM_NAMES = [
    "wte",
    "wpe",
    "rn1",
    "Wq",
    "Wk",
    "Wv",
    "Wo",
    "rn2",
    "W1",
    "W2",
    "rnF",
    "lm_head",
  ];

  const DECAY_PARAMS = new Set(["wte", "wpe", "Wq", "Wk", "Wv", "Wo", "W1", "W2", "lm_head"]);

  // Deterministic 32-bit PRNG (Mulberry32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeGaussian(rng) {
    let spare = null;
    return function randn(std) {
      if (spare !== null) {
        const v = spare;
        spare = null;
        return v * std;
      }
      let u1 = 0;
      let u2 = 0;
      while (u1 <= 1e-12) u1 = rng();
      u2 = rng();
      const mag = Math.sqrt(-2.0 * Math.log(u1));
      const z0 = mag * Math.cos(2.0 * Math.PI * u2);
      spare = mag * Math.sin(2.0 * Math.PI * u2);
      return z0 * std;
    };
  }

  // Matrix operations: A [M, K], B [K, N], C [M, N]
  function matmul(A, B, C, M, K, N) {
    for (let i = 0; i < M; i++) {
      const aRow = i * K;
      const cRow = i * N;
      for (let j = 0; j < N; j++) C[cRow + j] = 0;
      for (let k = 0; k < K; k++) {
        const aik = A[aRow + k];
        const bRow = k * N;
        for (let j = 0; j < N; j++) {
          C[cRow + j] += aik * B[bRow + j];
        }
      }
    }
  }

  // dA += dC @ B^T  (dC: [M, N], B: [K, N], dA: [M, K])
  function matmulAddGradA(dC, B, dA, M, K, N, zeroFirst) {
    for (let i = 0; i < M; i++) {
      const cRow = i * N;
      const aRow = i * K;
      for (let k = 0; k < K; k++) {
        const bRow = k * N;
        let sum = 0;
        for (let j = 0; j < N; j++) {
          sum += dC[cRow + j] * B[bRow + j];
        }
        if (zeroFirst) dA[aRow + k] = sum;
        else dA[aRow + k] += sum;
      }
    }
  }

  // dB += A^T @ dC  (A: [M, K], dC: [M, N], dB: [K, N])
  function matmulAddGradB(A, dC, dB, M, K, N) {
    for (let i = 0; i < M; i++) {
      const aRow = i * K;
      const cRow = i * N;
      for (let k = 0; k < K; k++) {
        const aik = A[aRow + k];
        const bRow = k * N;
        for (let j = 0; j < N; j++) {
          dB[bRow + j] += aik * dC[cRow + j];
        }
      }
    }
  }

  // 4 Built-in Corpora (CC0 arXiv abstracts / Public Domain Shakespeare / Python / Overfit Trap)
  const BUILTIN_CORPORA = {
    arxiv: {
      id: "arxiv",
      label: "arXiv Pretraining Abstracts",
      defaultPrompt: "The performance of a ",
      description: "~3.5 KB CC0 ML pretraining prose (FineWeb, DCLM, Dolma, RefinedWeb, DoReMi, Dedup)",
      text:
        "The performance of a large language model depends heavily on the quality and size of its pretraining dataset. " +
        "However, the pretraining datasets for state-of-the-art open language models are often not publicly available and very little is known about how they were created. " +
        "In this work, we introduce FineWeb, a fifteen-trillion token dataset derived from Common Crawl snapshots that produces better-performing language models than other open pretraining datasets. " +
        "To advance the understanding of how best to curate high-quality pretraining datasets, we carefully document and ablate all of the design choices used in FineWeb, including in-depth investigations of deduplication and filtering strategies. " +
        "In addition, we introduce FineWeb-Edu, a collection of educational text filtered from FineWeb. Language models pretrained on FineWeb-Edu exhibit dramatically better performance on knowledge and reasoning benchmarks.\n\n" +
        "We introduce DataComp for Language Models, a testbed for controlled dataset experiments with the goal of improving language models. " +
        "We provide a standardized corpus extracted from Common Crawl, effective pretraining recipes, and a broad suite of downstream evaluations. " +
        "Participants can experiment with data curation strategies such as deduplication, filtering, and data mixing across model scales. " +
        "We conduct extensive experiments and find that model-based filtering is key to assembling a high-quality training set. " +
        "Our results highlight the importance of dataset design for training language models and offer a starting point for further research on data curation.\n\n" +
        "Information about pretraining corpora used to train the best-performing language models is seldom discussed: commercial models rarely detail their data, and even open models are often released without accompanying training data or recipes. " +
        "As a result, it is challenging to conduct scientific research on language modeling, such as understanding how training data impacts model capabilities and limitations. " +
        "To facilitate scientific research on language model pretraining, we curate and release Dolma, an open English corpus built from a diverse mixture of web content, scientific papers, code, public-domain books, and encyclopedic materials. " +
        "We extensively document Dolma, including its design principles, details about its construction, and analyses of intermediate checkpoints to share what we have learned about data curation practices.\n\n" +
        "Large language models are commonly trained on a mixture of filtered web data and curated corpora such as books or technical papers. " +
        "We show that properly filtered and deduplicated web data alone can lead to powerful language models that outperform earlier baselines. " +
        "The mixture proportions of pretraining data domains greatly affect language model performance. " +
        "Domain reweighting trains a small proxy model to produce domain weights without knowledge of downstream tasks, then resamples the dataset with those domain weights to train a larger model more efficiently. " +
        "Deduplicating training data removes near-duplicate examples and long repetitive substrings, allowing language models to reach lower validation loss in fewer training steps while emitting memorized text ten times less frequently. " +
        "Finally, scaling laws show that balancing model parameters and training tokens under a fixed compute budget yields dramatically stronger pretraining efficiency than scaling model size alone.\n",
    },
    shakespeare: {
      id: "shakespeare",
      label: "Tiny Shakespeare",
      defaultPrompt: "ROMEO:\n",
      description: "~3.5 KB classic Shakespeare dialogue (public domain)",
      text:
        "ROMEO:\n" +
        "But soft, what light through yonder window breaks?\n" +
        "It is the east, and Juliet is the sun.\n" +
        "Arise, fair sun, and kill the envious moon,\n" +
        "Who is already sick and pale with grief,\n" +
        "That thou her maid art far more fair than she.\n" +
        "She speaks, yet she says nothing: what of that?\n" +
        "Her eye discourses; I will answer it.\n\n" +
        "JULIET:\n" +
        "O Romeo, Romeo! wherefore art thou Romeo?\n" +
        "Deny thy father and refuse thy name;\n" +
        "Or, if thou wilt not, be but sworn my love,\n" +
        "And I will no longer be a Capulet.\n" +
        "What is in a name? That which we call a rose\n" +
        "By any other name would smell as sweet.\n\n" +
        "ROMEO:\n" +
        "I take thee at thy word:\n" +
        "Call me but love, and I will be new baptized;\n" +
        "Henceforth I never will be Romeo.\n\n" +
        "JULIET:\n" +
        "What man art thou that thus bescreened in night\n" +
        "So stumblest on my counsel?\n\n" +
        "ROMEO:\n" +
        "By a name I know not how to tell thee who I am:\n" +
        "My name, dear saint, is hateful to myself,\n" +
        "Because it is an enemy to thee.\n\n" +
        "JULIET:\n" +
        "My ears have not yet drunk a hundred words\n" +
        "Of that tongue's utterance, yet I know the sound:\n" +
        "Art thou not Romeo and a Montague?\n\n" +
        "ROMEO:\n" +
        "Neither, fair saint, if either thee dislike.\n\n" +
        "HORATIO:\n" +
        "Speak to it, Horatio. Look where it comes again!\n" +
        "In the dead vast and middle of the night,\n" +
        "A figure like your father, armed at point,\n" +
        "Appears before them, and with solemn march\n" +
        "Goes slow and stately by them.\n\n" +
        "HAMLET:\n" +
        "To be, or not to be, that is the question:\n" +
        "Whether it is nobler in the mind to suffer\n" +
        "The slings and arrows of outrageous fortune,\n" +
        "Or to take arms against a sea of troubles,\n" +
        "And by opposing end them. To die, to sleep;\n" +
        "No more; and by a sleep to say we end\n" +
        "The heart-ache and the thousand natural shocks\n" +
        "That flesh is heir to.\n\n" +
        "POLONIUS:\n" +
        "Give thy thoughts no tongue,\n" +
        "Nor any unproportioned thought his act.\n" +
        "Be thou familiar, but by no means vulgar.\n" +
        "Give every man thy ear, but few thy voice;\n" +
        "Take each man's censure, but reserve thy judgment.\n" +
        "This above all: to thine own self be true,\n" +
        "And it must follow, as the night the day,\n" +
        "Thou canst not then be false to any man.\n\n" +
        "PROSPERO:\n" +
        "Our revels now are ended. These our actors,\n" +
        "As I foretold you, were all spirits and\n" +
        "Are melted into air, into thin air.\n" +
        "We are such stuff as dreams are made on,\n" +
        "And our little life is rounded with a sleep.\n\n" +
        "MACBETH:\n" +
        "Tomorrow, and tomorrow, and tomorrow,\n" +
        "Creeps in this petty pace from day to day,\n" +
        "To the last syllable of recorded time;\n" +
        "And all our yesterdays have lighted fools\n" +
        "The way to dusty death. Out, out, brief candle!\n" +
        "Life is but a walking shadow, a poor player\n" +
        "That struts and frets his hour upon the stage,\n" +
        "And then is heard no more.\n\n" +
        "PORTIA:\n" +
        "The quality of mercy is not strained,\n" +
        "It droppeth as the gentle rain from heaven\n" +
        "Upon the place beneath: it is twice blest;\n" +
        "It blesseth him that gives and him that takes.\n\n" +
        "JULIET:\n" +
        "Good night, good night! parting is such sweet sorrow,\n" +
        "That I shall say good night till it be morrow.\n\n" +
        "ROMEO:\n" +
        "Sleep dwell upon thine eyes, peace in thy breast!\n" +
        "Would I were sleep and peace, so sweet to rest!\n",
    },
    python: {
      id: "python",
      label: "Python Loops",
      defaultPrompt: "def ",
      description: "~2.5 KB clean Python loops, RMSNorm, softmax, AdamW, and training helpers",
      text:
        "def dot_product(xs, ys):\n" +
        "    total = 0.0\n" +
        "    for x, y in zip(xs, ys):\n" +
        "        total += x * y\n" +
        "    return total\n\n" +
        "def rms_norm(vec, weight, eps=1e-6):\n" +
        "    mean_sq = sum(v * v for v in vec) / len(vec)\n" +
        "    scale = (mean_sq + eps) ** -0.5\n" +
        "    out = []\n" +
        "    for v, w in zip(vec, weight):\n" +
        "        out.append(v * scale * w)\n" +
        "    return out\n\n" +
        "def softmax(logits):\n" +
        "    peak = max(logits)\n" +
        "    exps = [pow(2.718281828, x - peak) for x in logits]\n" +
        "    denom = sum(exps)\n" +
        "    return [e / denom for e in exps]\n\n" +
        "def cross_entropy(logits, target):\n" +
        "    probs = softmax(logits)\n" +
        "    p = max(probs[target], 1e-12)\n" +
        "    return -1.0 * math_log(p)\n\n" +
        "def linear_forward(rows, weight):\n" +
        "    result = []\n" +
        "    for row in rows:\n" +
        "        out_row = []\n" +
        "        for col in range(len(weight[0])):\n" +
        "            acc = 0.0\n" +
        "            for k in range(len(row)):\n" +
        "                acc += row[k] * weight[k][col]\n" +
        "            out_row.append(acc)\n" +
        "        result.append(out_row)\n" +
        "    return result\n\n" +
        "def clip_grad_norm(grads, max_norm=1.0):\n" +
        "    sq_sum = 0.0\n" +
        "    for g in grads:\n" +
        "        sq_sum += g * g\n" +
        "    norm = sq_sum ** 0.5\n" +
        "    if norm > max_norm:\n" +
        "        scale = max_norm / norm\n" +
        "        return [g * scale for g in grads]\n" +
        "    return list(grads)\n\n" +
        "def adamw_step(params, grads, m, v, step, lr=0.01, wd=0.01):\n" +
        "    b1, b2, eps = 0.9, 0.99, 1e-8\n" +
        "    bc1 = 1.0 - (b1 ** step)\n" +
        "    bc2 = 1.0 - (b2 ** step)\n" +
        "    for i in range(len(params)):\n" +
        "        params[i] -= lr * wd * params[i]\n" +
        "        m[i] = b1 * m[i] + (1.0 - b1) * grads[i]\n" +
        "        v[i] = b2 * v[i] + (1.0 - b2) * grads[i] * grads[i]\n" +
        "        m_hat = m[i] / bc1\n" +
        "        v_hat = v[i] / bc2\n" +
        "        params[i] -= lr * m_hat / ((v_hat ** 0.5) + eps)\n" +
        "    return params\n\n" +
        "def train_loop(steps, batch_size):\n" +
        "    losses = []\n" +
        "    for step in range(1, steps + 1):\n" +
        "        loss = compute_batch_loss(batch_size)\n" +
        "        losses.append(loss)\n" +
        "        if step % 25 == 0:\n" +
        "            avg = sum(losses[-25:]) / 25.0\n" +
        "            print(step, round(avg, 4))\n" +
        "    return losses\n\n" +
        "def cosine_lr(step, total_steps, max_lr=0.015, min_lr=0.001):\n" +
        "    ratio = min(1.0, step / max(1, total_steps))\n" +
        "    decay = 0.5 * (1.0 + math_cos(3.14159265 * ratio))\n" +
        "    return min_lr + (max_lr - min_lr) * decay\n\n" +
        "def count_tokens(text):\n" +
        "    counts = {}\n" +
        "    for ch in text:\n" +
        "        counts[ch] = counts.get(ch, 0) + 1\n" +
        "    return counts\n",
    },
    trap: {
      id: "trap",
      label: "4-Line Trap (Memorize!)",
      defaultPrompt: "cat sat ",
      description: "4 short lines repeated in train (90%) + unseen held-out lines in val (10%) — watch train loss plummet while val climbs!",
      text:
        (
          "cat sat on the warm mat.\n" +
          "dog ran in the cold fog.\n" +
          "owl hid in the tall oak.\n" +
          "fox dug by the gray log.\n"
        ).repeat(22) +
        "fresh words drift past this tiny loop.\n" +
        "sharp weights fail when text is new.\n" +
        "held out loss climbs as train drops.\n" +
        "memorizing four lines breaks val.\n",
    },
  };

  function buildCorpus(rawText, blockSize) {
    const clean = typeof rawText === "string" && rawText.length > 0 ? rawText : BUILTIN_CORPORA.arxiv.text;
    const charSet = new Set();
    for (let i = 0; i < clean.length; i++) charSet.add(clean[i]);
    const chars = Array.from(charSet).sort();
    const charToId = new Map();
    for (let i = 0; i < chars.length; i++) charToId.set(chars[i], i);

    const allIds = new Int32Array(clean.length);
    for (let i = 0; i < clean.length; i++) {
      allIds[i] = charToId.get(clean[i]);
    }

    const minSlice = blockSize + 2;
    let splitIdx = Math.floor(allIds.length * 0.9);
    let trainIds;
    let valIds;

    if (allIds.length >= minSlice * 2) {
      if (allIds.length - splitIdx < minSlice) {
        splitIdx = allIds.length - minSlice;
      }
      if (splitIdx < minSlice) {
        splitIdx = minSlice;
      }
      trainIds = allIds.subarray(0, splitIdx);
      valIds = allIds.subarray(splitIdx);
    } else {
      const reps = Math.ceil((minSlice * 2) / Math.max(1, allIds.length));
      const tiled = new Int32Array(allIds.length * reps);
      for (let r = 0; r < reps; r++) {
        tiled.set(allIds, r * allIds.length);
      }
      const cut = Math.max(minSlice, Math.floor(tiled.length * 0.9));
      trainIds = tiled.subarray(0, cut);
      valIds = tiled.subarray(Math.min(cut, tiled.length - minSlice));
    }

    return {
      text: clean,
      chars,
      charToId,
      vocabSize: chars.length,
      allIds,
      trainIds,
      valIds,
    };
  }

  class MicroHatchling {
    constructor(text, options) {
      const opts = options || {};
      this.blockSize = opts.blockSize || 24;
      this.dModel = opts.dModel || 24;
      this.nHeads = opts.nHeads || 2;
      if (this.dModel % this.nHeads !== 0) {
        throw new Error("dModel must be divisible by nHeads");
      }
      this.headDim = this.dModel / this.nHeads;
      this.dFF = opts.dFF || 48;
      this.batchSize = opts.batchSize || 12;
      this.rmsEps = opts.rmsEps || 1e-6;
      this.seed = opts.seed !== undefined ? opts.seed >>> 0 : 1337;

      // Optimizer hyperparameters
      this.optimizer = opts.optimizer || "adamw"; // "adamw" | "sgd"
      this.lr = opts.lr !== undefined ? opts.lr : 0.015;
      this.beta1 = opts.beta1 !== undefined ? opts.beta1 : 0.9;
      this.beta2 = opts.beta2 !== undefined ? opts.beta2 : 0.99;
      this.adamEps = opts.adamEps !== undefined ? opts.adamEps : 1e-8;
      this.weightDecay = opts.weightDecay !== undefined ? opts.weightDecay : 0.005;
      this.gradClip = opts.gradClip !== undefined ? opts.gradClip : 2.0;

      this.corpus = buildCorpus(text, this.blockSize);
      this.vocabSize = this.corpus.vocabSize;

      this._allocateParameters();
      this._allocateBuffers();
      this.reset(this.seed);
    }

    _allocateParameters() {
      const V = this.vocabSize;
      const T = this.blockSize;
      const d = this.dModel;
      const dFF = this.dFF;

      const shapes = {
        wte: V * d,
        wpe: T * d,
        rn1: d,
        Wq: d * d,
        Wk: d * d,
        Wv: d * d,
        Wo: d * d,
        rn2: d,
        W1: d * dFF,
        W2: dFF * d,
        rnF: d,
        lm_head: d * V,
      };

      this.params = {};
      this.grads = {};
      this.adamM = {};
      this.adamV = {};
      let total = 0;

      for (let i = 0; i < PARAM_NAMES.length; i++) {
        const name = PARAM_NAMES[i];
        const size = shapes[name];
        this.params[name] = new Float64Array(size);
        this.grads[name] = new Float64Array(size);
        this.adamM[name] = new Float64Array(size);
        this.adamV[name] = new Float64Array(size);
        total += size;
      }
      this.paramCount = total;
    }

    _allocateBuffers() {
      const T = this.blockSize;
      const d = this.dModel;
      const dFF = this.dFF;
      const V = this.vocabSize;
      const H = this.nHeads;

      this._buf = {
        x0: new Float64Array(T * d),
        r1: new Float64Array(T),
        xhat1: new Float64Array(T * d),
        xn1: new Float64Array(T * d),
        Q: new Float64Array(T * d),
        K: new Float64Array(T * d),
        Vproj: new Float64Array(T * d),
        attProbs: new Float64Array(H * T * T),
        ctx: new Float64Array(T * d),
        attOut: new Float64Array(T * d),
        h1: new Float64Array(T * d),
        r2: new Float64Array(T),
        xhat2: new Float64Array(T * d),
        xn2: new Float64Array(T * d),
        z1: new Float64Array(T * dFF),
        a1: new Float64Array(T * dFF),
        geluDeriv: new Float64Array(T * dFF),
        mlpOut: new Float64Array(T * d),
        h2: new Float64Array(T * d),
        rF: new Float64Array(T),
        xhatF: new Float64Array(T * d),
        xf: new Float64Array(T * d),
        logits: new Float64Array(T * V),

        // Backward scratch
        dLogits: new Float64Array(T * V),
        dxf: new Float64Array(T * d),
        dh2: new Float64Array(T * d),
        dh1: new Float64Array(T * d),
        da1: new Float64Array(T * dFF),
        dz1: new Float64Array(T * dFF),
        dxn2: new Float64Array(T * d),
        dx0: new Float64Array(T * d),
        dctx: new Float64Array(T * d),
        dQ: new Float64Array(T * d),
        dK: new Float64Array(T * d),
        dV: new Float64Array(T * d),
        dxn1: new Float64Array(T * d),
        dpBuf: new Float64Array(T),
        scoreBuf: new Float64Array(T),
        batchX: new Int32Array(this.batchSize * T),
        batchY: new Int32Array(this.batchSize * T),
      };
    }

    reset(seed) {
      if (seed !== undefined) this.seed = seed >>> 0;
      const initRng = mulberry32(this.seed);
      const randn = makeGaussian(initRng);
      this._batchRng = mulberry32((this.seed ^ 0x9e3779b9) >>> 0);
      this._sampleRng = mulberry32((this.seed ^ 0x85ebca6b) >>> 0);

      const d = this.dModel;
      const dFF = this.dFF;
      const stdEmb = 0.08;
      const stdAttn = 1.0 / Math.sqrt(d);
      const stdRes = 1.0 / Math.sqrt(2 * d);
      const stdW2 = 1.0 / Math.sqrt(2 * dFF);
      const stdHead = 0.08;

      const initNormal = (arr, std) => {
        for (let i = 0; i < arr.length; i++) arr[i] = randn(std);
      };

      initNormal(this.params.wte, stdEmb);
      initNormal(this.params.wpe, stdEmb);
      this.params.rn1.fill(1.0);
      initNormal(this.params.Wq, stdAttn);
      initNormal(this.params.Wk, stdAttn);
      initNormal(this.params.Wv, stdAttn);
      initNormal(this.params.Wo, stdRes);
      this.params.rn2.fill(1.0);
      initNormal(this.params.W1, stdAttn);
      initNormal(this.params.W2, stdW2);
      this.params.rnF.fill(1.0);
      initNormal(this.params.lm_head, stdHead);

      for (let i = 0; i < PARAM_NAMES.length; i++) {
        const name = PARAM_NAMES[i];
        this.grads[name].fill(0);
        this.adamM[name].fill(0);
        this.adamV[name].fill(0);
      }

      this.stepCount = 0;
      this.exploded = false;
      this.spiking = false;
      this.lastGradNorm = 0;
      this.lastTrainLoss = null;
      this.lastValLoss = null;
      this.history = [];
      this.lastAttention = null;

      this._buildValBatches();
    }

    _buildValBatches() {
      const valIds = this.corpus.valIds;
      const T = this.blockSize;
      const maxStart = Math.max(0, valIds.length - T - 1);
      const count = Math.max(1, Math.min(8, maxStart + 1));
      this._valX = new Int32Array(count * T);
      this._valY = new Int32Array(count * T);
      this._valCount = count;

      for (let b = 0; b < count; b++) {
        const start = count === 1 ? 0 : Math.floor((b * maxStart) / (count - 1));
        for (let t = 0; t < T; t++) {
          this._valX[b * T + t] = valIds[start + t];
          this._valY[b * T + t] = valIds[start + t + 1];
        }
      }
    }

    sampleBatch(B) {
      const batchSize = B || this.batchSize;
      const T = this.blockSize;
      const trainIds = this.corpus.trainIds;
      const maxStart = Math.max(1, trainIds.length - T - 1);
      const xBatch = batchSize === this.batchSize ? this._buf.batchX : new Int32Array(batchSize * T);
      const yBatch = batchSize === this.batchSize ? this._buf.batchY : new Int32Array(batchSize * T);

      for (let b = 0; b < batchSize; b++) {
        const start = Math.floor(this._batchRng() * maxStart);
        const base = b * T;
        for (let t = 0; t < T; t++) {
          xBatch[base + t] = trainIds[start + t];
          yBatch[base + t] = trainIds[start + t + 1];
        }
      }
      return { xBatch, yBatch, B: batchSize, T };
    }

    _forwardSequence(xSeq, L) {
      const d = this.dModel;
      const dFF = this.dFF;
      const V = this.vocabSize;
      const H = this.nHeads;
      const Dh = this.headDim;
      const eps = this.rmsEps;
      const scale = 1.0 / Math.sqrt(Dh);
      const p = this.params;
      const buf = this._buf;

      // 1. Embeddings: x0 = wte[tok] + wpe[pos]
      for (let t = 0; t < L; t++) {
        const tokOff = xSeq[t] * d;
        const posOff = t * d;
        for (let i = 0; i < d; i++) {
          buf.x0[posOff + i] = p.wte[tokOff + i] + p.wpe[posOff + i];
        }
      }

      // 2. Pre-attention RMSNorm (rn1)
      for (let t = 0; t < L; t++) {
        const row = t * d;
        let ss = 0;
        for (let i = 0; i < d; i++) {
          const v = buf.x0[row + i];
          ss += v * v;
        }
        const r = 1.0 / Math.sqrt(ss / d + eps);
        buf.r1[t] = r;
        for (let i = 0; i < d; i++) {
          const xh = buf.x0[row + i] * r;
          buf.xhat1[row + i] = xh;
          buf.xn1[row + i] = p.rn1[i] * xh;
        }
      }

      // 3. Q, K, V projections
      matmul(buf.xn1, p.Wq, buf.Q, L, d, d);
      matmul(buf.xn1, p.Wk, buf.K, L, d, d);
      matmul(buf.xn1, p.Wv, buf.Vproj, L, d, d);

      // 4. Multi-head causal scaled dot-product attention
      for (let h = 0; h < H; h++) {
        const hOff = h * Dh;
        const attHeadBase = h * L * L;
        for (let t = 0; t < L; t++) {
          const qBase = t * d + hOff;
          let maxScore = -Infinity;
          for (let k = 0; k <= t; k++) {
            const kBase = k * d + hOff;
            let dot = 0;
            for (let i = 0; i < Dh; i++) {
              dot += buf.Q[qBase + i] * buf.K[kBase + i];
            }
            const sc = dot * scale;
            buf.scoreBuf[k] = sc;
            if (sc > maxScore) maxScore = sc;
          }
          let sumExp = 0;
          const rowBase = attHeadBase + t * L;
          for (let k = 0; k <= t; k++) {
            const e = Math.exp(buf.scoreBuf[k] - maxScore);
            buf.attProbs[rowBase + k] = e;
            sumExp += e;
          }
          const invSum = 1.0 / sumExp;
          for (let k = 0; k <= t; k++) {
            buf.attProbs[rowBase + k] *= invSum;
          }
          for (let k = t + 1; k < L; k++) {
            buf.attProbs[rowBase + k] = 0;
          }
          const cBase = t * d + hOff;
          for (let i = 0; i < Dh; i++) buf.ctx[cBase + i] = 0;
          for (let k = 0; k <= t; k++) {
            const prob = buf.attProbs[rowBase + k];
            const vBase = k * d + hOff;
            for (let i = 0; i < Dh; i++) {
              buf.ctx[cBase + i] += prob * buf.Vproj[vBase + i];
            }
          }
        }
      }

      // 5. Output projection + residual
      matmul(buf.ctx, p.Wo, buf.attOut, L, d, d);
      const totalD = L * d;
      for (let idx = 0; idx < totalD; idx++) {
        buf.h1[idx] = buf.x0[idx] + buf.attOut[idx];
      }

      // 6. Pre-MLP RMSNorm (rn2)
      for (let t = 0; t < L; t++) {
        const row = t * d;
        let ss = 0;
        for (let i = 0; i < d; i++) {
          const v = buf.h1[row + i];
          ss += v * v;
        }
        const r = 1.0 / Math.sqrt(ss / d + eps);
        buf.r2[t] = r;
        for (let i = 0; i < d; i++) {
          const xh = buf.h1[row + i] * r;
          buf.xhat2[row + i] = xh;
          buf.xn2[row + i] = p.rn2[i] * xh;
        }
      }

      // 7. MLP: W1 -> tanh-GELU -> W2 + residual
      matmul(buf.xn2, p.W1, buf.z1, L, d, dFF);
      const totalFF = L * dFF;
      for (let idx = 0; idx < totalFF; idx++) {
        const z = buf.z1[idx];
        const z2 = z * z;
        const u = SQRT_2_OVER_PI * (z + GELU_A * z * z2);
        const th = Math.tanh(u);
        buf.a1[idx] = 0.5 * z * (1.0 + th);
        buf.geluDeriv[idx] =
          0.5 * (1.0 + th) + 0.5 * z * (1.0 - th * th) * SQRT_2_OVER_PI * (1.0 + 3.0 * GELU_A * z2);
      }
      matmul(buf.a1, p.W2, buf.mlpOut, L, dFF, d);
      for (let idx = 0; idx < totalD; idx++) {
        buf.h2[idx] = buf.h1[idx] + buf.mlpOut[idx];
      }

      // 8. Final RMSNorm (rnF)
      for (let t = 0; t < L; t++) {
        const row = t * d;
        let ss = 0;
        for (let i = 0; i < d; i++) {
          const v = buf.h2[row + i];
          ss += v * v;
        }
        const r = 1.0 / Math.sqrt(ss / d + eps);
        buf.rF[t] = r;
        for (let i = 0; i < d; i++) {
          const xh = buf.h2[row + i] * r;
          buf.xhatF[row + i] = xh;
          buf.xf[row + i] = p.rnF[i] * xh;
        }
      }

      // 9. LM head logits [L, V]
      matmul(buf.xf, p.lm_head, buf.logits, L, d, V);
    }

    // Exact forward-only loss on a batch (used for val loss & numerical grad check)
    computeLoss(xBatch, yBatch, B, T) {
      const seqLen = T || this.blockSize;
      const V = this.vocabSize;
      const buf = this._buf;
      const invBT = 1.0 / (B * seqLen);
      let totalLoss = 0;

      for (let b = 0; b < B; b++) {
        const xSeq = xBatch.subarray(b * seqLen, (b + 1) * seqLen);
        this._forwardSequence(xSeq, seqLen);

        for (let t = 0; t < seqLen; t++) {
          const lOff = t * V;
          const tgt = yBatch[b * seqLen + t];
          let maxL = -Infinity;
          for (let v = 0; v < V; v++) {
            const val = buf.logits[lOff + v];
            if (val > maxL) maxL = val;
          }
          let sumExp = 0;
          for (let v = 0; v < V; v++) {
            sumExp += Math.exp(buf.logits[lOff + v] - maxL);
          }
          const logSumExp = maxL + Math.log(sumExp);
          totalLoss += (logSumExp - buf.logits[lOff + tgt]) * invBT;
        }
      }
      return totalLoss;
    }

    // Exact analytical forward + backward pass accumulating gradients for all 12 parameter tensors
    forwardAndBackward(xBatch, yBatch, B, T) {
      const seqLen = T || this.blockSize;
      const d = this.dModel;
      const dFF = this.dFF;
      const V = this.vocabSize;
      const H = this.nHeads;
      const Dh = this.headDim;
      const scale = 1.0 / Math.sqrt(Dh);
      const p = this.params;
      const g = this.grads;
      const buf = this._buf;

      for (let i = 0; i < PARAM_NAMES.length; i++) {
        g[PARAM_NAMES[i]].fill(0);
      }

      const invBT = 1.0 / (B * seqLen);
      const totalD = seqLen * d;
      const totalFF = seqLen * dFF;
      let totalLoss = 0;

      for (let b = 0; b < B; b++) {
        const base = b * seqLen;
        const xSeq = xBatch.subarray(base, base + seqLen);
        this._forwardSequence(xSeq, seqLen);

        // Softmax cross-entropy loss & dLogits
        for (let t = 0; t < seqLen; t++) {
          const lOff = t * V;
          const tgt = yBatch[base + t];
          let maxL = -Infinity;
          for (let v = 0; v < V; v++) {
            const val = buf.logits[lOff + v];
            if (val > maxL) maxL = val;
          }
          let sumExp = 0;
          for (let v = 0; v < V; v++) {
            const e = Math.exp(buf.logits[lOff + v] - maxL);
            buf.dLogits[lOff + v] = e;
            sumExp += e;
          }
          const logSumExp = maxL + Math.log(sumExp);
          totalLoss += (logSumExp - buf.logits[lOff + tgt]) * invBT;
          const invSum = 1.0 / sumExp;
          for (let v = 0; v < V; v++) {
            const prob = buf.dLogits[lOff + v] * invSum;
            buf.dLogits[lOff + v] = (prob - (v === tgt ? 1.0 : 0.0)) * invBT;
          }
        }

        // 10. LM head backward
        matmulAddGradA(buf.dLogits, p.lm_head, buf.dxf, seqLen, d, V, true);
        matmulAddGradB(buf.xf, buf.dLogits, g.lm_head, seqLen, d, V);

        // 11. Final RMSNorm backward (rnF)
        for (let t = 0; t < seqLen; t++) {
          const row = t * d;
          const r = buf.rF[t];
          let dot = 0;
          for (let i = 0; i < d; i++) {
            const dy = buf.dxf[row + i];
            const xh = buf.xhatF[row + i];
            g.rnF[i] += dy * xh;
            dot += dy * p.rnF[i] * xh;
          }
          dot /= d;
          for (let i = 0; i < d; i++) {
            buf.dh2[row + i] = r * (buf.dxf[row + i] * p.rnF[i] - buf.xhatF[row + i] * dot);
          }
        }

        // 12. MLP backward + residual
        for (let idx = 0; idx < totalD; idx++) buf.dh1[idx] = buf.dh2[idx];
        matmulAddGradA(buf.dh2, p.W2, buf.da1, seqLen, dFF, d, true);
        matmulAddGradB(buf.a1, buf.dh2, g.W2, seqLen, dFF, d);
        for (let idx = 0; idx < totalFF; idx++) {
          buf.dz1[idx] = buf.da1[idx] * buf.geluDeriv[idx];
        }
        matmulAddGradA(buf.dz1, p.W1, buf.dxn2, seqLen, d, dFF, true);
        matmulAddGradB(buf.xn2, buf.dz1, g.W1, seqLen, d, dFF);

        // 13. Pre-MLP RMSNorm backward (rn2) -> adds into dh1
        for (let t = 0; t < seqLen; t++) {
          const row = t * d;
          const r = buf.r2[t];
          let dot = 0;
          for (let i = 0; i < d; i++) {
            const dy = buf.dxn2[row + i];
            const xh = buf.xhat2[row + i];
            g.rn2[i] += dy * xh;
            dot += dy * p.rn2[i] * xh;
          }
          dot /= d;
          for (let i = 0; i < d; i++) {
            buf.dh1[row + i] += r * (buf.dxn2[row + i] * p.rn2[i] - buf.xhat2[row + i] * dot);
          }
        }

        // 14. Attention residual + Wo backward
        for (let idx = 0; idx < totalD; idx++) buf.dx0[idx] = buf.dh1[idx];
        matmulAddGradA(buf.dh1, p.Wo, buf.dctx, seqLen, d, d, true);
        matmulAddGradB(buf.ctx, buf.dh1, g.Wo, seqLen, d, d);

        // 15. Multi-head causal attention backward
        buf.dQ.fill(0, 0, totalD);
        buf.dK.fill(0, 0, totalD);
        buf.dV.fill(0, 0, totalD);

        for (let h = 0; h < H; h++) {
          const hOff = h * Dh;
          const attHeadBase = h * seqLen * seqLen;
          for (let t = 0; t < seqLen; t++) {
            const cBase = t * d + hOff;
            const rowBase = attHeadBase + t * seqLen;
            let dotP = 0;
            for (let k = 0; k <= t; k++) {
              const prob = buf.attProbs[rowBase + k];
              const vBase = k * d + hOff;
              let dp = 0;
              for (let i = 0; i < Dh; i++) {
                const dc = buf.dctx[cBase + i];
                dp += dc * buf.Vproj[vBase + i];
                buf.dV[vBase + i] += prob * dc;
              }
              buf.dpBuf[k] = dp;
              dotP += prob * dp;
            }
            const qBase = t * d + hOff;
            for (let k = 0; k <= t; k++) {
              const prob = buf.attProbs[rowBase + k];
              const da = prob * (buf.dpBuf[k] - dotP);
              const gs = scale * da;
              const kBase = k * d + hOff;
              for (let i = 0; i < Dh; i++) {
                buf.dQ[qBase + i] += gs * buf.K[kBase + i];
                buf.dK[kBase + i] += gs * buf.Q[qBase + i];
              }
            }
          }
        }

        // 16. Q, K, V linear projections backward
        matmulAddGradA(buf.dQ, p.Wq, buf.dxn1, seqLen, d, d, true);
        matmulAddGradB(buf.xn1, buf.dQ, g.Wq, seqLen, d, d);

        matmulAddGradA(buf.dK, p.Wk, buf.dxn1, seqLen, d, d, false);
        matmulAddGradB(buf.xn1, buf.dK, g.Wk, seqLen, d, d);

        matmulAddGradA(buf.dV, p.Wv, buf.dxn1, seqLen, d, d, false);
        matmulAddGradB(buf.xn1, buf.dV, g.Wv, seqLen, d, d);

        // 17. Pre-attention RMSNorm backward (rn1) -> adds into dx0
        for (let t = 0; t < seqLen; t++) {
          const row = t * d;
          const r = buf.r1[t];
          let dot = 0;
          for (let i = 0; i < d; i++) {
            const dy = buf.dxn1[row + i];
            const xh = buf.xhat1[row + i];
            g.rn1[i] += dy * xh;
            dot += dy * p.rn1[i] * xh;
          }
          dot /= d;
          for (let i = 0; i < d; i++) {
            buf.dx0[row + i] += r * (buf.dxn1[row + i] * p.rn1[i] - buf.xhat1[row + i] * dot);
          }
        }

        // 18. Token & position embedding gradients
        for (let t = 0; t < seqLen; t++) {
          const tokOff = xSeq[t] * d;
          const posOff = t * d;
          for (let i = 0; i < d; i++) {
            const gradVal = buf.dx0[posOff + i];
            g.wte[tokOff + i] += gradVal;
            g.wpe[posOff + i] += gradVal;
          }
        }
      }

      // Global L2 gradient norm
      let sqNorm = 0;
      for (let i = 0; i < PARAM_NAMES.length; i++) {
        const arr = g[PARAM_NAMES[i]];
        for (let j = 0; j < arr.length; j++) {
          sqNorm += arr[j] * arr[j];
        }
      }
      const gradNorm = Math.sqrt(sqNorm);
      this.lastGradNorm = gradNorm;
      return { loss: totalLoss, gradNorm };
    }

    evalValLoss() {
      const loss = this.computeLoss(this._valX, this._valY, this._valCount, this.blockSize);
      this.lastValLoss = loss;
      return loss;
    }

    // Evaluate initial step-0 validation loss without advancing RNG or weights
    evalInitialState() {
      if (this.lastValLoss === null) {
        this.evalValLoss();
      }
      return {
        step: this.stepCount,
        trainLoss: this.lastTrainLoss,
        valLoss: this.lastValLoss,
        gradNorm: this.lastGradNorm,
      };
    }

    step(options) {
      const opts = options || {};
      const lr = opts.lr !== undefined ? opts.lr : this.lr;
      const optimizer = opts.optimizer || this.optimizer;
      const gradClip = opts.gradClip !== undefined ? opts.gradClip : this.gradClip;

      const batch = this.sampleBatch(this.batchSize);
      const { loss, gradNorm } = this.forwardAndBackward(batch.xBatch, batch.yBatch, batch.B, batch.T);

      this.stepCount += 1;
      this.lastTrainLoss = loss;

      if (!Number.isFinite(loss) || !Number.isFinite(gradNorm) || loss > 20) {
        this.exploded = true;
      }
      this.spiking = !this.exploded && Number.isFinite(loss) && this.stepCount > 1 && loss > Math.log(this.vocabSize) * 1.05;

      // Optional global gradient norm clipping
      let clipScale = 1.0;
      if (gradClip && gradClip > 0 && Number.isFinite(gradNorm) && gradNorm > gradClip) {
        clipScale = gradClip / gradNorm;
      }

      if (optimizer === "adamw") {
        const b1 = this.beta1;
        const b2 = this.beta2;
        const eps = this.adamEps;
        const wd = this.weightDecay;
        const bc1 = 1.0 - Math.pow(b1, this.stepCount);
        const bc2 = 1.0 - Math.pow(b2, this.stepCount);

        for (let pIdx = 0; pIdx < PARAM_NAMES.length; pIdx++) {
          const name = PARAM_NAMES[pIdx];
          const w = this.params[name];
          const gr = this.grads[name];
          const m = this.adamM[name];
          const v = this.adamV[name];
          const useWd = DECAY_PARAMS.has(name) ? wd : 0;

          for (let i = 0; i < w.length; i++) {
            const gi = gr[i] * clipScale;
            if (useWd > 0) {
              w[i] -= lr * useWd * w[i];
            }
            const mi = b1 * m[i] + (1.0 - b1) * gi;
            const vi = b2 * v[i] + (1.0 - b2) * gi * gi;
            m[i] = mi;
            v[i] = vi;
            const mHat = mi / bc1;
            const vHat = vi / bc2;
            w[i] -= (lr * mHat) / (Math.sqrt(vHat) + eps);
          }
        }
      } else {
        // Plain SGD
        for (let pIdx = 0; pIdx < PARAM_NAMES.length; pIdx++) {
          const name = PARAM_NAMES[pIdx];
          const w = this.params[name];
          const gr = this.grads[name];
          for (let i = 0; i < w.length; i++) {
            w[i] -= lr * (gr[i] * clipScale);
          }
        }
      }

      // Check post-update non-finite weights
      if (!this.exploded) {
        for (let i = 0; i < this.params.lm_head.length; i++) {
          if (!Number.isFinite(this.params.lm_head[i]) || Math.abs(this.params.lm_head[i]) > 1e4) {
            this.exploded = true;
            break;
          }
        }
      }

      let valLoss = this.lastValLoss;
      if (this.stepCount === 1 || this.stepCount % 5 === 0 || this.exploded) {
        valLoss = this.evalValLoss();
        if (!Number.isFinite(valLoss) || valLoss > 20) {
          this.exploded = true;
        }
      }

      const point = {
        step: this.stepCount,
        trainLoss: loss,
        valLoss: valLoss,
        gradNorm: gradNorm,
        exploded: this.exploded,
        spiking: this.spiking,
      };
      this.history.push(point);
      if (this.history.length > 2000) {
        this.history.shift();
      }
      return point;
    }

    encodePrompt(promptStr) {
      const ids = [];
      const map = this.corpus.charToId;
      if (typeof promptStr === "string") {
        for (let i = 0; i < promptStr.length; i++) {
          const id = map.get(promptStr[i]);
          if (id !== undefined) ids.push(id);
        }
      }
      if (ids.length === 0) {
        ids.push(this.corpus.trainIds[0] || 0);
      }
      return ids;
    }

    // Forward inference capturing live [nHeads][L][L] causal attention probabilities
    inspectAttention(promptStr, maxChars) {
      const cap = Math.min(maxChars || 16, this.blockSize);
      const rawIds = this.encodePrompt(promptStr);
      const sliceIds = rawIds.length > cap ? rawIds.slice(rawIds.length - cap) : rawIds;
      const L = sliceIds.length;
      const seq = new Int32Array(sliceIds);
      this._forwardSequence(seq, L);

      const H = this.nHeads;
      const heads = [];
      for (let h = 0; h < H; h++) {
        const mat = new Float64Array(L * L);
        const offset = h * L * L;
        for (let idx = 0; idx < L * L; idx++) {
          mat[idx] = this._buf.attProbs[offset + idx];
        }
        heads.push(mat);
      }

      const chars = sliceIds.map((id) => this.corpus.chars[id]);
      this.lastAttention = {
        seqLen: L,
        nHeads: H,
        chars,
        tokens: sliceIds,
        heads,
      };
      return this.lastAttention;
    }

    // Live autoregressive sampler from current weights
    sample(promptStr, maxNew, temperature, customRng) {
      const count = maxNew !== undefined ? maxNew : 120;
      const temp = Math.max(0.05, temperature !== undefined ? temperature : 0.8);
      const rng = customRng || this._sampleRng;
      const V = this.vocabSize;
      const T = this.blockSize;

      if (this.exploded) {
        return {
          prompt: promptStr || "",
          generated: "",
          fullText: (promptStr || "") + " [weights diverged — lower LR or click Reset]",
          exploded: true,
        };
      }

      const ctx = this.encodePrompt(promptStr);
      const generatedChars = [];
      const probs = new Float64Array(V);

      for (let step = 0; step < count; step++) {
        const start = Math.max(0, ctx.length - T);
        const L = ctx.length - start;
        const seq = new Int32Array(L);
        for (let i = 0; i < L; i++) seq[i] = ctx[start + i];

        this._forwardSequence(seq, L);
        const lOff = (L - 1) * V;

        let maxL = -Infinity;
        for (let v = 0; v < V; v++) {
          const val = this._buf.logits[lOff + v] / temp;
          if (!Number.isFinite(val)) {
            return {
              prompt: promptStr || "",
              generated: generatedChars.join(""),
              fullText: (promptStr || "") + generatedChars.join("") + " [diverged]",
              exploded: true,
            };
          }
          if (val > maxL) maxL = val;
        }

        let sumExp = 0;
        for (let v = 0; v < V; v++) {
          const e = Math.exp(this._buf.logits[lOff + v] / temp - maxL);
          probs[v] = e;
          sumExp += e;
        }

        const r = rng() * sumExp;
        let cdf = 0;
        let nextId = V - 1;
        for (let v = 0; v < V; v++) {
          cdf += probs[v];
          if (r <= cdf) {
            nextId = v;
            break;
          }
        }

        ctx.push(nextId);
        generatedChars.push(this.corpus.chars[nextId]);
      }

      const promptPrefix = typeof promptStr === "string" && promptStr.length > 0 ? promptStr : this.corpus.chars[ctx[0]];
      const generated = generatedChars.join("");
      return {
        prompt: promptPrefix,
        generated,
        fullText: promptPrefix + generated,
        exploded: false,
      };
    }

    getParamSummary() {
      const out = {};
      for (let i = 0; i < PARAM_NAMES.length; i++) {
        const name = PARAM_NAMES[i];
        out[name] = this.params[name].length;
      }
      out.total = this.paramCount;
      return out;
    }
  }

  return {
    MicroHatchling,
    BUILTIN_CORPORA,
    PARAM_NAMES,
    mulberry32,
    buildCorpus,
  };
});
