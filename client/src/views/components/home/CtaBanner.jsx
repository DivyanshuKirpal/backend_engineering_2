// CtaBanner (section 5): the closing sign-up banner, for visitors only.

export function CtaBanner() {
  return (
    <section className="cta container" aria-labelledby="cta-title">
      <div className="cta-box">
        <div>
          <h2 className="cta-title" id="cta-title">Start with 10,000 demo USDT.</h2>
          <p className="cta-body">Make an account, place your first order, then watch it move from the queue to the ledger.</p>
        </div>
        <a className="btn btn-primary btn-lg" href="/register">Create a demo account</a>
      </div>
    </section>
  );
}
