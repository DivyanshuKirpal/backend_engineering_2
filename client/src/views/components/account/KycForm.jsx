// KycForm (section 5; board Account · Verification): name, date of birth and
// country; the document type, its number and a photo of it, with an optional
// selfie; and the tick for "This is a sample document". KycApplication shows
// what was sent once it is under review or decided (not drawn yet).
//
// Under the files, once one is chosen, a progress bar follows the upload
// (F9): its state is the useReducer in useUpload, moved by the choices made
// here and by the progress Axios reports while the form is on its way.

import { Checkbox, Field, RadioCards, Select } from '../ui/Field.jsx';
import { FileDrop } from '../ui/FileDrop.jsx';
import { Panel } from '../ui/Panel.jsx';
import { useUpload } from '../../useUpload.js';

const UPLOAD_TEXT = {
  chosen: () => 'Not uploaded yet',
  uploading: (percent) => `Uploading… ${percent}%`,
  done: () => 'Uploaded',
  failed: () => 'The upload failed',
};

/** A <progress> with its words beside it; nothing until a file is chosen. */
function UploadProgress({ upload }) {
  if (upload.phase === 'idle') return null;
  return (
    <div className={`upload-progress upload-progress-${upload.phase}`}>
      <label className="upload-progress-label" htmlFor="kyc-upload">{UPLOAD_TEXT[upload.phase](upload.percent)}</label>
      <progress id="kyc-upload" max={100} value={upload.percent} />
    </div>
  );
}

/** f: the verification presenter's form vm. */
export function KycForm({ f, actions }) {
  const [upload, dispatch] = useUpload('/kyc');
  const submit = (e) => {
    e.preventDefault();
    actions.submit();
  };
  const chooseDocument = (file) => {
    actions.setDocumentImage(file);
    dispatch({ type: 'choose', chosen: Boolean(file || f.selfieImage) });
  };
  const chooseSelfie = (file) => {
    actions.setSelfieImage(file);
    dispatch({ type: 'choose', chosen: Boolean(file || f.documentImage) });
  };
  const foot = (
    <>
      <p className="panel-foot-note">Only admins can open your images, and every time one does it goes in the audit log.</p>
      <button type="submit" className="btn btn-primary" disabled={f.busy}>{f.busy ? 'Sending…' : 'Submit for review'}</button>
    </>
  );
  return (
    <Panel as="form" label="Your details" labelId="kyc-form-label" className="kyc-form" onSubmit={submit} foot={foot}>
      <div className="kyc-row">
        <Field id="kyc-name" label="Full legal name" placeholder="As printed on the document" value={f.fullName} error={f.errors.fullName} autocomplete="name" onInput={actions.setFullName} />
        <Field
          id="kyc-dob"
          label="Date of birth"
          placeholder="DD / MM / YYYY"
          value={f.dob}
          error={f.errors.dob}
          hint="You need to be 18 or older."
          inputmode="numeric"
          autocomplete="bday"
          maxlength={14}
          onInput={actions.setDob}
        />
        <Select id="kyc-country" label="Country" value={f.country} options={f.countryOptions} error={f.errors.country} onChange={actions.setCountry} />
      </div>
      <RadioCards name="kyc-document-type" legend="Document type" value={f.documentType} options={f.documentTypeOptions} error={f.errors.documentType} onChange={actions.setDocumentType} />
      <div className="kyc-number">
        <Field id="kyc-number" label="Document number" value={f.documentNumber} error={f.errors.documentNumber} hint="We keep only the last 4 characters." autocomplete="off" onInput={actions.setDocumentNumber} />
      </div>
      <div className="kyc-files">
        <FileDrop id="kyc-document" label="Photo of the document" file={f.documentImage} error={f.errors.documentImage} hint="JPEG or PNG, up to 5 MB" icon="upload" onFile={chooseDocument} />
        <FileDrop id="kyc-selfie" label="Selfie holding it · optional" file={f.selfieImage} error={f.errors.selfieImage} hint="JPEG or PNG, up to 5 MB" icon="user" optional onFile={chooseSelfie} />
      </div>
      <UploadProgress upload={upload} />
      <Checkbox id="kyc-sample" label="This is a sample document, not a real ID." checked={f.sample} error={f.errors.sample} onChange={actions.setSample} />
    </Panel>
  );
}

/** app: { facts: [{ key, label, value }] } */
export function KycApplication({ app }) {
  return (
    <Panel label="Your application" labelId="kyc-application-label" className="kyc-application">
      <dl className="kyc-facts">
        {app.facts.map((fact) => <div key={fact.key}><dt className="field-label">{fact.label}</dt><dd>{fact.value}</dd></div>)}
      </dl>
      <p className="undesigned-note">Not drawn yet: what was sent, once it is under review.</p>
    </Panel>
  );
}
