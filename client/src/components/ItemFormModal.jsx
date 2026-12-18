import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Loader, Package, Search, Send, X } from 'lucide-react';

import { ApiError } from '../api/items.js';
import { CATEGORY_META, CATEGORY_OPTIONS, TYPE_OPTIONS } from '../constants/items.js';
import { toDateInputValue, todayAsDateInput } from '../utils/format.js';

const MIN_DATE = '2000-01-01';
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function buildInitialValues(item, initialType) {
  if (item) {
    return {
      type: item.type,
      title: item.title,
      category: item.category,
      location: item.location,
      occurredAt: toDateInputValue(item.occurredAt),
      description: item.description,
      contactName: item.contactName,
      contactEmail: item.contactEmail,
      status: item.status,
    };
  }

  return {
    type: initialType === 'found' ? 'found' : 'lost',
    title: '',
    category: '',
    location: '',
    occurredAt: '',
    description: '',
    contactName: '',
    contactEmail: '',
    status: 'open',
  };
}

/** Client-side mirror of the server's validation rules for fast feedback. */
function validateForm(values, isEdit) {
  const errors = {};

  if (!['lost', 'found'].includes(values.type)) {
    errors.type = 'Choose whether you lost or found the item.';
  }

  const title = values.title.trim();
  if (title.length < 3) errors.title = 'Title must be at least 3 characters.';
  else if (title.length > 80) errors.title = 'Title cannot exceed 80 characters.';

  if (!CATEGORY_META[values.category]) {
    errors.category = 'Choose a category for the item.';
  }

  const location = values.location.trim();
  if (location.length < 2) errors.location = 'Location must be at least 2 characters.';
  else if (location.length > 80) errors.location = 'Location cannot exceed 80 characters.';

  if (!values.occurredAt) {
    errors.occurredAt = 'Occurred date is required.';
  } else if (!DATE_ONLY_PATTERN.test(values.occurredAt)) {
    errors.occurredAt = 'Enter a valid date.';
  } else {
    const parsed = new Date(`${values.occurredAt}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== values.occurredAt) {
      errors.occurredAt = 'Enter a valid calendar date.';
    } else if (values.occurredAt < MIN_DATE) {
      errors.occurredAt = 'Occurred date cannot be before 2000-01-01.';
    } else if (values.occurredAt > todayAsDateInput()) {
      errors.occurredAt = 'Occurred date cannot be in the future.';
    }
  }

  const description = values.description.trim();
  if (description.length < 10) errors.description = 'Description must be at least 10 characters.';
  else if (description.length > 600) errors.description = 'Description cannot exceed 600 characters.';

  const contactName = values.contactName.trim();
  if (contactName.length < 2) errors.contactName = 'Contact name must be at least 2 characters.';
  else if (contactName.length > 60) errors.contactName = 'Contact name cannot exceed 60 characters.';

  const contactEmail = values.contactEmail.trim();
  if (!contactEmail) errors.contactEmail = 'Contact email is required.';
  else if (contactEmail.length > 254) errors.contactEmail = 'Contact email cannot exceed 254 characters.';
  else if (!EMAIL_PATTERN.test(contactEmail)) errors.contactEmail = 'Enter a valid email address.';

  if (isEdit && !['open', 'resolved'].includes(values.status)) {
    errors.status = 'Status must be open or resolved.';
  }

  return errors;
}

export function ItemFormModal({ item = null, initialType = 'lost', onClose, onSubmit }) {
  const isEdit = Boolean(item);
  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const titleInputRef = useRef(null);

  const [values, setValues] = useState(() => buildInitialValues(item, initialType));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }

    const focusTimer = setTimeout(() => titleInputRef.current?.focus(), 0);

    return () => {
      clearTimeout(focusTimer);
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      }
    };
  }, []);

  function requestClose() {
    if (submitting) return;
    onClose();
  }

  function handleCancel(event) {
    event.preventDefault();
    requestClose();
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) requestClose();
  }

  function applyChange(nextValues, changedField) {
    setValues(nextValues);

    if (errors[changedField]) {
      const nextErrors = validateForm(nextValues, isEdit);
      setErrors((previous) => {
        const updated = { ...previous };
        if (nextErrors[changedField]) updated[changedField] = nextErrors[changedField];
        else delete updated[changedField];
        return updated;
      });
    }

    if (formError) setFormError('');
  }

  function handleChange(event) {
    const { name, value } = event.target;
    applyChange({ ...values, [name]: value }, name);
  }

  function handleTypeChange(type) {
    applyChange({ ...values, type }, 'type');
  }

  function focusFirstInvalid(fieldErrors) {
    const firstField = Object.keys(fieldErrors)[0];
    if (!firstField) return;

    const selector =
      firstField === 'type'
        ? '#type-lost'
        : firstField === 'status'
          ? '#status'
          : `[name="${firstField}"]`;

    formRef.current?.querySelector(selector)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateForm(values, isEdit);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please fix the highlighted fields before posting.');
      focusFirstInvalid(nextErrors);
      return;
    }

    const payload = {
      type: values.type,
      title: values.title.trim(),
      category: values.category,
      location: values.location.trim(),
      occurredAt: values.occurredAt,
      description: values.description.trim(),
      contactName: values.contactName.trim(),
      contactEmail: values.contactEmail.trim(),
      ...(isEdit ? { status: values.status } : {}),
    };

    setSubmitting(true);
    setFormError('');

    try {
      await onSubmit(payload, item);
      // On success the parent closes and unmounts this dialog, so there is no
      // need to reset `submitting` here.
    } catch (error) {
      let fieldErrors = {};
      let message = error?.message ?? 'Could not save the report. Please try again.';

      if (error instanceof ApiError && Array.isArray(error.details) && error.details.length > 0) {
        for (const detail of error.details) {
          const field = detail.path?.split('.')[0];
          if (field && Object.hasOwn(buildInitialValues(item, initialType), field)) {
            fieldErrors[field] ??= detail.message;
          }
        }
      }

      if (Object.keys(fieldErrors).length > 0) {
        fieldErrors = { ...nextErrors, ...fieldErrors };
        setErrors(fieldErrors);
        message = 'Please fix the highlighted fields and try again.';
        focusFirstInvalid(fieldErrors);
      }

      setFormError(message);
      setSubmitting(false);
    }
  }

  const maxDate = todayAsDateInput();

  return (
    <dialog
      ref={dialogRef}
      className="modal form-modal"
      aria-labelledby="form-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <form ref={formRef} className="modal__surface form" onSubmit={handleSubmit} noValidate>
        <header className="form__header">
          <div>
            <p className="eyebrow eyebrow--compact">{isEdit ? `Editing ${item.ref}` : 'New report'}</p>
            <h2 id="form-title">{isEdit ? 'Update the report' : 'What did you lose or find?'}</h2>
            <p className="form__intro">
              {isEdit
                ? 'Keep the details accurate so the right person can find it.'
                : 'A few clear details go a long way. You can edit or resolve the report later.'}
            </p>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={requestClose}
            aria-label="Close form"
            disabled={submitting}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="form__body">
          {formError ? (
            <div className="inline-alert" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <fieldset className="form__fields" disabled={submitting}>
            <div className="field field--full">
              <span className="field__label" id="type-label">
                Report type
              </span>
              <div className="type-picker" role="group" aria-labelledby="type-label">
                {TYPE_OPTIONS.map((option) => {
                  const selected = values.type === option.value;
                  const TypeIcon = option.value === 'lost' ? Search : Package;

                  return (
                    <button
                      key={option.value}
                      id={`type-${option.value}`}
                      type="button"
                      className={`type-option type-option--${option.value}${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      aria-describedby={errors.type ? 'type-error' : undefined}
                      onClick={() => handleTypeChange(option.value)}
                    >
                      <span className="type-option__icon" aria-hidden="true">
                        <TypeIcon size={19} />
                      </span>
                      <span className="type-option__text">
                        <strong>{option.label}</strong>
                        <small>{option.helper}</small>
                      </span>
                      <span className="type-option__check" aria-hidden="true">
                        {selected ? <Check size={13} /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.type ? (
                <p className="field__error" id="type-error">
                  {errors.type}
                </p>
              ) : null}
            </div>

            <div className="field field--full">
              <label htmlFor="title">Title</label>
              <input
                ref={titleInputRef}
                id="title"
                name="title"
                type="text"
                value={values.title}
                onChange={handleChange}
                placeholder="e.g. Black laptop sleeve with charger"
                maxLength={80}
                autoComplete="off"
                aria-invalid={Boolean(errors.title) || undefined}
                aria-describedby={errors.title ? 'title-error' : undefined}
              />
              {errors.title ? (
                <p className="field__error" id="title-error">
                  {errors.title}
                </p>
              ) : null}
            </div>

            <div className={`form__row${isEdit ? ' form__row--three' : ''}`}>
              <div className="field">
                <label htmlFor="category">Category</label>
                <select
                  id="category"
                  name="category"
                  value={values.category}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.category) || undefined}
                  aria-describedby={errors.category ? 'category-error' : undefined}
                >
                  <option value="">Choose a category</option>
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.value}
                    </option>
                  ))}
                </select>
                {errors.category ? (
                  <p className="field__error" id="category-error">
                    {errors.category}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="occurredAt">{values.type === 'lost' ? 'Date lost' : 'Date found'}</label>
                <input
                  id="occurredAt"
                  name="occurredAt"
                  type="date"
                  value={values.occurredAt}
                  onChange={handleChange}
                  min={MIN_DATE}
                  max={maxDate}
                  aria-invalid={Boolean(errors.occurredAt) || undefined}
                  aria-describedby={errors.occurredAt ? 'occurredAt-error' : undefined}
                />
                {errors.occurredAt ? (
                  <p className="field__error" id="occurredAt-error">
                    {errors.occurredAt}
                  </p>
                ) : null}
              </div>

              {isEdit ? (
                <div className="field">
                  <label htmlFor="status">Status</label>
                  <select
                    id="status"
                    name="status"
                    value={values.status}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.status) || undefined}
                    aria-describedby={errors.status ? 'status-error' : undefined}
                  >
                    <option value="open">Open</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  {errors.status ? (
                    <p className="field__error" id="status-error">
                      {errors.status}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="field field--full">
              <label htmlFor="location">{values.type === 'lost' ? 'Where did you lose it?' : 'Where did you find it?'}</label>
              <input
                id="location"
                name="location"
                type="text"
                value={values.location}
                onChange={handleChange}
                placeholder="e.g. Central Library, 2nd floor reading room"
                maxLength={80}
                autoComplete="off"
                aria-invalid={Boolean(errors.location) || undefined}
                aria-describedby={errors.location ? 'location-error' : undefined}
              />
              {errors.location ? (
                <p className="field__error" id="location-error">
                  {errors.location}
                </p>
              ) : null}
            </div>

            <div className="field field--full">
              <div className="field__label-row">
                <label htmlFor="description">Description</label>
                <span className="field__counter">{values.description.length}/600</span>
              </div>
              <textarea
                id="description"
                name="description"
                rows={4}
                value={values.description}
                onChange={handleChange}
                placeholder="Share colour, brand, distinguishing marks, and where you last saw it."
                maxLength={600}
                aria-invalid={Boolean(errors.description) || undefined}
                aria-describedby={
                  errors.description ? 'description-error' : 'description-hint'
                }
              />
              {errors.description ? (
                <p className="field__error" id="description-error">
                  {errors.description}
                </p>
              ) : (
                <p className="field__hint" id="description-hint">
                  Avoid sharing sensitive details like bank information or ID numbers.
                </p>
              )}
            </div>

            <div className="form__row">
              <div className="field">
                <label htmlFor="contactName">Your name</label>
                <input
                  id="contactName"
                  name="contactName"
                  type="text"
                  value={values.contactName}
                  onChange={handleChange}
                  placeholder="e.g. Aisha Khan"
                  maxLength={60}
                  autoComplete="name"
                  aria-invalid={Boolean(errors.contactName) || undefined}
                  aria-describedby={errors.contactName ? 'contactName-error' : undefined}
                />
                {errors.contactName ? (
                  <p className="field__error" id="contactName-error">
                    {errors.contactName}
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="contactEmail">Contact email</label>
                <input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  value={values.contactEmail}
                  onChange={handleChange}
                  placeholder="you@example.edu"
                  maxLength={254}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.contactEmail) || undefined}
                  aria-describedby={
                    errors.contactEmail ? 'contactEmail-error' : 'contactEmail-hint'
                  }
                />
                {errors.contactEmail ? (
                  <p className="field__error" id="contactEmail-error">
                    {errors.contactEmail}
                  </p>
                ) : (
                  <p className="field__hint" id="contactEmail-hint">
                    Shown only on this item&apos;s detail view.
                  </p>
                )}
              </div>
            </div>
          </fieldset>
        </div>

        <footer className="form__footer">
          <p className="form__footer-note">Fields marked by errors need a quick fix.</p>
          <div className="form__footer-actions">
            <button
              type="button"
              className="button button--ghost"
              onClick={requestClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="button button--primary" disabled={submitting}>
              {submitting ? (
                <Loader size={17} className="spin" aria-hidden="true" />
              ) : isEdit ? (
                <Check size={17} aria-hidden="true" />
              ) : (
                <Send size={17} aria-hidden="true" />
              )}
              {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Post to the board'}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
