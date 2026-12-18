import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle,
  Clock,
  Copy,
  Hash,
  Loader,
  Mail,
  MapPin,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

import { getCategoryMeta } from '../constants/items.js';
import { formatDate, formatRelative } from '../utils/format.js';

export function ItemDetailModal({
  item,
  onClose,
  onEdit,
  onToggleStatus,
  onDelete,
  onCopyError,
}) {
  const dialogRef = useRef(null);
  const copiedTimerRef = useRef(null);
  const [busyAction, setBusyAction] = useState(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [actionError, setActionError] = useState('');
  const [copied, setCopied] = useState(false);

  const isLost = item.type === 'lost';
  const isResolved = item.status === 'resolved';
  const category = getCategoryMeta(item.category);
  const CategoryIcon = category.icon;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
      }
    };
  }, []);

  useEffect(
    () => () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  function requestClose() {
    if (busyAction) return;
    onClose();
  }

  function handleCancel(event) {
    event.preventDefault();
    requestClose();
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) requestClose();
  }

  async function handleToggleStatus() {
    setActionError('');
    setBusyAction('status');

    try {
      await onToggleStatus(item);
    } catch (error) {
      setActionError(error?.message ?? 'Could not update the report. Please try again.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDelete() {
    setActionError('');
    setBusyAction('delete');

    try {
      await onDelete(item);
    } catch (error) {
      setActionError(error?.message ?? 'Could not delete the report. Please try again.');
      setBusyAction(null);
    }
  }

  async function handleCopyEmail() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard is not available');
      await navigator.clipboard.writeText(item.contactEmail);
      setCopied(true);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopyError?.();
    }
  }

  const mailSubject = encodeURIComponent(`CampusCrate ${item.ref}: ${item.title}`);
  const mailtoHref = `mailto:${item.contactEmail}?subject=${mailSubject}`;

  return (
    <dialog
      ref={dialogRef}
      className="modal detail-modal"
      aria-labelledby="detail-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="modal__surface">
        <header className={`detail-hero detail-hero--${item.type}`}>
          <div className="detail-hero__top">
            <div className="detail-hero__badges">
              <span className={`type-badge type-badge--on-color type-badge--${item.type}`}>
                <span className="type-badge__dot" aria-hidden="true" />
                {isLost ? 'Lost item' : 'Found item'}
              </span>
              <span className={`status-pill${isResolved ? ' status-pill--resolved' : ''}`}>
                {isResolved ? 'Resolved' : 'Open'}
              </span>
            </div>

            <button
              type="button"
              className="icon-button icon-button--on-color"
              onClick={requestClose}
              aria-label="Close details"
              disabled={Boolean(busyAction)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <p className="detail-hero__category">
            <CategoryIcon size={16} aria-hidden="true" />
            {item.category}
          </p>
          <h2 id="detail-title">{item.title}</h2>
        </header>

        <div className="modal__body detail-body">
          <p className="detail-description">{item.description}</p>

          <dl className="detail-grid">
            <div className="detail-fact">
              <dt>
                <span className="detail-fact__icon" aria-hidden="true">
                  <MapPin size={18} />
                </span>
                {isLost ? 'Where it was lost' : 'Where it was found'}
              </dt>
              <dd>{item.location}</dd>
            </div>

            <div className="detail-fact">
              <dt>
                <span className="detail-fact__icon" aria-hidden="true">
                  <Calendar size={18} />
                </span>
                {isLost ? 'Date lost' : 'Date found'}
              </dt>
              <dd>{formatDate(item.occurredAt)}</dd>
            </div>

            <div className="detail-fact">
              <dt>
                <span className="detail-fact__icon" aria-hidden="true">
                  <Clock size={18} />
                </span>
                Posted
              </dt>
              <dd>
                {formatDate(item.createdAt)} · {formatRelative(item.createdAt)}
              </dd>
            </div>

            <div className="detail-fact">
              <dt>
                <span className="detail-fact__icon" aria-hidden="true">
                  <Hash size={18} />
                </span>
                Reference code
              </dt>
              <dd>{item.ref}</dd>
            </div>
          </dl>

          {isResolved ? (
            <div className="resolved-note">
              <CheckCircle size={20} aria-hidden="true" />
              <p>
                <strong>This report has been resolved.</strong> It was marked as resolved on{' '}
                {formatDate(item.resolvedAt || item.updatedAt)}. You can still reopen it if needed.
              </p>
            </div>
          ) : null}

          <section className="contact-card" aria-label="Contact details">
            <div className="contact-card__person">
              <span className="contact-card__label">Contact {item.contactName}</span>
              <a href={mailtoHref}>{item.contactEmail}</a>
            </div>

            <div className="contact-card__actions">
              <button
                type="button"
                className="button button--secondary button--small"
                onClick={handleCopyEmail}
              >
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy email'}
              </button>
              <a className="button button--primary button--small" href={mailtoHref}>
                <Mail size={16} aria-hidden="true" />
                Email
              </a>
            </div>
          </section>

          {confirmingDelete ? (
            <div className="delete-confirm" role="alertdialog" aria-label="Confirm deletion">
              <span className="delete-confirm__icon" aria-hidden="true">
                <AlertCircle size={20} />
              </span>
              <div className="delete-confirm__text">
                <strong>Remove this report?</strong>
                <p>
                  This permanently deletes {item.ref} from the board. It cannot be undone.
                </p>
              </div>
              <div className="delete-confirm__actions">
                <button
                  type="button"
                  className="button button--ghost button--small"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={Boolean(busyAction)}
                >
                  Keep it
                </button>
                <button
                  type="button"
                  className="button button--danger button--small"
                  onClick={handleDelete}
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === 'delete' ? (
                    <Loader size={16} className="spin" aria-hidden="true" />
                  ) : (
                    <Trash2 size={16} aria-hidden="true" />
                  )}
                  {busyAction === 'delete' ? 'Deleting…' : 'Delete report'}
                </button>
              </div>
            </div>
          ) : null}

          {actionError ? (
            <p className="inline-alert" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{actionError}</span>
            </p>
          ) : null}
        </div>

        <footer className="modal__footer detail-footer">
          <button
            type="button"
            className="button button--ghost"
            onClick={() => onEdit(item)}
            disabled={Boolean(busyAction)}
          >
            <Pencil size={17} aria-hidden="true" />
            Edit details
          </button>

          <div className="detail-footer__right">
            {!confirmingDelete ? (
              <button
                type="button"
                className="button button--ghost button--danger-text"
                onClick={() => {
                  setActionError('');
                  setConfirmingDelete(true);
                }}
                disabled={Boolean(busyAction)}
              >
                <Trash2 size={17} aria-hidden="true" />
                Delete
              </button>
            ) : null}

            <button
              type="button"
              className={`button ${isResolved ? 'button--secondary' : 'button--primary'}`}
              onClick={handleToggleStatus}
              disabled={Boolean(busyAction)}
            >
              {busyAction === 'status' ? (
                <Loader size={17} className="spin" aria-hidden="true" />
              ) : isResolved ? (
                <RotateCcw size={17} aria-hidden="true" />
              ) : (
                <CheckCircle size={17} aria-hidden="true" />
              )}
              {busyAction === 'status'
                ? 'Updating…'
                : isResolved
                  ? 'Reopen item'
                  : 'Mark as resolved'}
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
