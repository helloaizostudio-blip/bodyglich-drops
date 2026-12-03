import { motion } from 'framer-motion';

// Shown when the server has no AI key. Honest about it — no fake edit is ever shown.
export default function SetupNotice({ unreachable, onSkip }) {
  return (
    <motion.div className="card setup" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <div className="setup-emoji" aria-hidden="true">🧶✂️</div>
      <h3 className="hand">The sweater machine is still being set up</h3>
      <p>
        The little elves who knit sweaters onto photos need a magic key first, so the photo part
        isn't switched on yet. Nothing is broken, it just needs one tiny step ♡
      </p>

      <details className="setup-details">
        <summary>For the person who made this gift 🛠️</summary>
        {unreachable ? (
          <p>
            The <code>/api</code> backend didn't respond. Deploy with Netlify (functions included) or run{' '}
            <code>npm run dev</code> locally.
          </p>
        ) : (
          <ol>
            <li>
              Get an API key: <b>Replicate</b> (<code>REPLICATE_API_TOKEN</code>) or <b>OpenAI</b> (
              <code>OPENAI_API_KEY</code>).
            </li>
            <li>
              Netlify → Site configuration → Environment variables → add it, then <b>redeploy</b>.
              <br />
              Locally: put it in <code>.env</code> and restart <code>npm run dev</code>.
            </li>
            <li>Reload this page. The upload button will appear ✨</li>
          </ol>
        )}
      </details>

      <button type="button" className="btn btn-ghost" onClick={onSkip}>
        Skip to my little note ♡
      </button>
    </motion.div>
  );
}
