// MarketAdminTable and MarketFormModal (section 5, AdminMarketsPage). Not
// drawn yet: the table follows Fees, the form the account pages' fields.

import { AssetIcon } from '../market/AssetIcon.jsx';
import { NumberField, Select } from '../ui/Field.jsx';
import { Modal } from '../ui/Overlay.jsx';
import { StatusMarker } from '../ui/StatusMarker.jsx';

const HEAD = [['Market'], ['Status'], ['Maker', 'num'], ['Taker', 'num'], ['Smallest order', 'num'], ['Smallest amount', 'num'], ['Price step', 'num'], ['Amount step', 'num'], [null, 'num']];

/** rows: the markets presenter's rows. actions: { startEdit, askHalt, askResume } */
export function MarketAdminTable({ rows, startEdit, askHalt, askResume }) {
  return (
    <table className="table market-admin-table">
      <caption className="sr-only">Every market with its fees and limits</caption>
      <thead>
        <tr>{HEAD.map(([label, cls]) => <th key={label ?? 'actions'} scope="col" className={cls}>{label ?? <span className="sr-only">Actions</span>}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <th scope="row"><span className="market-admin-name"><AssetIcon tile={r.tile} size="sm" />{r.market}</span></th>
            <td><StatusMarker status={r.status} size="sm" /></td>
            <td className="num t-mono">{r.maker}</td>
            <td className="num t-mono">{r.taker}</td>
            <td className="num t-mono">{r.minOrder}</td>
            <td className="num t-mono">{r.minQty}</td>
            <td className="num t-mono">{r.tick}</td>
            <td className="num t-mono">{r.step}</td>
            <td className="num">
              <span className="market-admin-actions">
                <button type="button" className="btn btn-secondary btn-sm" aria-label={`Edit ${r.market}`} onClick={() => startEdit(r.key)}>Edit</button>
                {r.canPause
                  ? r.halted
                    ? <button type="button" className="btn btn-buy btn-sm" aria-label={`Resume ${r.market}`} onClick={() => askResume(r.key)}>Resume</button>
                    : <button type="button" className="btn btn-danger-outline btn-sm" aria-label={`Halt ${r.market}`} onClick={() => askHalt(r.key)}>Halt</button>
                  : null}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function NumberRow({ fields, setField }) {
  return (
    <div className="market-form-row">
      {fields.map((f) => (
        <NumberField
          key={f.key}
          id={f.id}
          label={f.label}
          value={f.value}
          unit={f.unit}
          error={f.error}
          hint={f.hint}
          disabled={f.disabled}
          labelOutside
          onInput={(v) => setField(f.key, v)}
        />
      ))}
    </div>
  );
}

const nothing = () => {};

/** form: the markets presenter's form vm. actions: { setField, submitForm, closeForm } */
export function MarketFormModal({ form, setField, submitForm, closeForm }) {
  const submit = (e) => {
    e.preventDefault();
    submitForm();
  };
  return (
    <Modal title={form.title} titleId="market-form-title" onClose={closeForm} className="market-form-dialog">
      <form className="dialog-form" noValidate onSubmit={submit}>
        <div className="dialog-body market-form">
          {form.base
            ? (
              <div className="market-form-row">
                <Select id="market-baseAsset" label="Asset" value={form.base.value} options={form.base.options} error={form.base.error} hint={form.base.hint} onChange={(v) => setField('baseAsset', v)} />
                <Select id="market-quoteAsset" label="Quoted in" value={form.quote.value} options={form.quote.options} hint={form.quote.hint} disabled onChange={nothing} />
              </div>
            )
            : null}
          <fieldset className="market-form-group">
            <legend className="panel-label">Fees</legend>
            <NumberRow fields={form.fees} setField={setField} />
            {form.feeNote ? <p className="field-hint">{form.feeNote}</p> : null}
          </fieldset>
          <fieldset className="market-form-group">
            <legend className="panel-label">Minimums</legend>
            <NumberRow fields={form.limits} setField={setField} />
          </fieldset>
          <fieldset className="market-form-group">
            <legend className="panel-label">Tick and step</legend>
            <NumberRow fields={form.rules} setField={setField} />
          </fieldset>
          {form.error ? <p className="field-error market-form-error" role="alert">{form.error}</p> : null}
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={closeForm}>Close</button>
          <button type="submit" className="btn btn-primary" disabled={form.busy}>{form.busy ? 'Saving…' : form.submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}
