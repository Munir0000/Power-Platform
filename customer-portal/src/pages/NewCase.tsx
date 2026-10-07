import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../session/session';
import { usePageTitle } from '../shared/format';
import { createCase } from '../shared/services/caseService';
import { getMyCompanyId } from '../shared/services/profileService';
import { SignPanel } from '../components/SignPanel';
import { SelectField } from '../components/SelectField';
import { useNotify } from '../components/Toasts';
import { AlertIcon, ArrowLeftIcon } from '../components/Icons';
import {
  CASE_DESCRIPTION_MAX,
  CASE_PRIORITY,
  CASE_TITLE_MAX,
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  type CaseCategory,
  type CasePriority,
} from '../types/portal';

type FieldName = 'title' | 'description' | 'category' | 'priority';
type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = ['title', 'description', 'category', 'priority'];
const FIELD_LABEL: Record<FieldName, string> = { title: 'Title', description: 'Description', category: 'Category', priority: 'Priority' };
const FIELD_ID: Record<FieldName, string> = { title: 'case-title', description: 'case-description', category: 'case-category', priority: 'case-priority' };

const CATEGORY_ITEMS = CATEGORY_OPTIONS.map((o) => ({ value: String(o.value), label: o.label }));
const PRIORITY_ITEMS = PRIORITY_OPTIONS.map((o) => ({ value: String(o.value), label: o.label }));

function validate(values: Values): Errors {
  const errors: Errors = {};
  const title = values.title.trim();
  if (!title) errors.title = 'Enter a short title for the problem.';
  else if (title.length < 5) errors.title = 'Make the title a little longer so the service desk can spot it (at least 5 characters).';
  else if (title.length > CASE_TITLE_MAX) errors.title = `Keep the title to ${CASE_TITLE_MAX} characters or fewer.`;
  const description = values.description.trim();
  if (!description) errors.description = 'Describe what is happening and what you have already tried.';
  else if (description.length > CASE_DESCRIPTION_MAX) errors.description = `Keep the description to ${CASE_DESCRIPTION_MAX} characters or fewer.`;
  if (!values.category) errors.category = 'Choose the category that fits best.';
  if (!values.priority) errors.priority = 'Choose how urgent this is.';
  return errors;
}

export default function NewCase() {
  usePageTitle('Raise a case');
  const { user } = useSession();
  const navigate = useNavigate();
  const notify = useNotify();
  const [values, setValues] = useState<Values>({ title: '', description: '', category: '', priority: String(CASE_PRIORITY.Normal) });
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const errors = validate(values);
  const visibleError = (name: FieldName) => (submitted || touched[name] ? errors[name] : undefined);
  const set = (name: FieldName) => (value: string) => setValues((current) => ({ ...current, [name]: value }));
  const blur = (name: FieldName) => () => setTouched((current) => ({ ...current, [name]: true }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setSaveError(null);
    if (Object.keys(errors).length > 0) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    if (!user) return;

    setSaving(true);
    try {
      const accountId = await getMyCompanyId(user.contactId).catch(() => null);
      const id = await createCase(
        {
          title: values.title,
          description: values.description,
          category: Number(values.category) as CaseCategory,
          priority: Number(values.priority) as CasePriority,
        },
        { contactId: user.contactId, accountId },
      );
      notify('Case raised', 'success', 'The service desk can see it now. You can follow it here.');
      navigate(`/cases/${id}`);
    } catch {
      setSaveError('Your case was not sent. Your answers are still here, so you can try again.');
      setSaving(false);
      requestAnimationFrame(() => alertRef.current?.focus());
    }
  }

  const errorList = FIELD_ORDER.filter((name) => errors[name]);
  const titleLength = values.title.trim().length;
  const descriptionLength = values.description.trim().length;

  return (
    <div className="page">
      <SignPanel
        title="Raise a case"
        description="Tell the service desk what is wrong. It goes straight to them."
        back={
          <Link to="/cases" className="back-link">
            <ArrowLeftIcon size={18} />
            My cases
          </Link>
        }
      />

      <div className="page__body page__body--form">
        <form className="form-card" noValidate onSubmit={handleSubmit} aria-describedby="form-required-note">
          <p className="form-card__note" id="form-required-note">All fields are required.</p>

          {submitted && errorList.length > 0 && (
            <div className="error-summary" role="alert" tabIndex={-1} ref={summaryRef} aria-labelledby="error-summary-title">
              <h2 id="error-summary-title" className="error-summary__title">
                <AlertIcon size={18} />
                Check {errorList.length === 1 ? 'this field' : `these ${errorList.length} fields`}
              </h2>
              <ul className="error-summary__list">
                {errorList.map((name) => (
                  <li key={name}>
                    <a href={`#${FIELD_ID[name]}`} onClick={(event) => { event.preventDefault(); document.getElementById(FIELD_ID[name])?.focus(); }}>
                      {FIELD_LABEL[name]}: {errors[name]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {saveError && (
            <div className="inline-alert" role="alert" tabIndex={-1} ref={alertRef}>
              <AlertIcon size={18} />
              <p>{saveError}</p>
            </div>
          )}

          <div className="field" data-invalid={visibleError('title') ? '' : undefined}>
            <label className="field__label" htmlFor="case-title">Title</label>
            <p className="field__hint" id="case-title-hint">A short summary, like "Laptop will not charge on the desk dock".</p>
            <input
              id="case-title"
              className="input"
              value={values.title}
              onChange={(event) => set('title')(event.target.value)}
              onBlur={blur('title')}
              maxLength={CASE_TITLE_MAX + 20}
              aria-invalid={visibleError('title') ? true : undefined}
              aria-describedby={['case-title-hint', 'case-title-count', visibleError('title') ? 'case-title-error' : ''].filter(Boolean).join(' ')}
              autoComplete="off"
              enterKeyHint="next"
            />
            <div className="field__footer">
              {visibleError('title') ? <p className="field__error" id="case-title-error">{visibleError('title')}</p> : <span />}
              <span className="field__count" id="case-title-count" data-over={titleLength > CASE_TITLE_MAX ? '' : undefined}>
                {titleLength}/{CASE_TITLE_MAX}
              </span>
            </div>
          </div>

          <div className="field" data-invalid={visibleError('description') ? '' : undefined}>
            <label className="field__label" htmlFor="case-description">Description</label>
            <p className="field__hint" id="case-description-hint">What is happening, when it started, and anything you have already tried.</p>
            <textarea
              id="case-description"
              className="input textarea"
              rows={6}
              value={values.description}
              onChange={(event) => set('description')(event.target.value)}
              onBlur={blur('description')}
              aria-invalid={visibleError('description') ? true : undefined}
              aria-describedby={['case-description-hint', 'case-description-count', visibleError('description') ? 'case-description-error' : ''].filter(Boolean).join(' ')}
            />
            <div className="field__footer">
              {visibleError('description') ? <p className="field__error" id="case-description-error">{visibleError('description')}</p> : <span />}
              <span className="field__count" id="case-description-count" data-over={descriptionLength > CASE_DESCRIPTION_MAX ? '' : undefined}>
                {descriptionLength}/{CASE_DESCRIPTION_MAX}
              </span>
            </div>
          </div>

          <div className="form-card__row">
            <SelectField
              id="case-category"
              label="Category"
              options={CATEGORY_ITEMS}
              value={values.category}
              onChange={set('category')}
              onBlur={blur('category')}
              placeholder="Choose a category"
              error={visibleError('category')}
            />
            <SelectField
              id="case-priority"
              label="Priority"
              options={PRIORITY_ITEMS}
              value={values.priority}
              onChange={set('priority')}
              onBlur={blur('priority')}
              error={visibleError('priority')}
            />
          </div>

          <div className="form-card__actions">
            <button type="submit" className="button button--primary button--lg" disabled={saving} aria-disabled={saving}>
              {saving ? 'Sending your case…' : 'Submit case'}
            </button>
            <Link to="/cases" className="text-link">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
