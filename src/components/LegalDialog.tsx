import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CloseIcon, WindowIcons } from './ui/Icons';

interface LegalDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * The legal notice, as a modal over the page (it used to be a page of its own).
 * A native <dialog>: the browser traps focus inside, closes it on Escape,
 * makes the page behind inert and gives focus back to the button that opened
 * it. A click on the dim backdrop closes it too. The content is only rendered
 * while open, so the page's markup is unchanged until someone asks for it.
 */
const LegalDialog = ({ open, onClose }: LegalDialogProps) => {
  const [t] = useTranslation('global');
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!open) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    // The page behind must not scroll; the gutter stays reserved so nothing shifts.
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    html.style.scrollbarGutter = 'stable';
    return () => {
      html.style.removeProperty('overflow');
      html.style.removeProperty('scrollbar-gutter');
    };
  }, [open]);

  const sections = [
    { heading: t('legal_notice.editor_heading'), body: t('legal_notice.editor_body'), note: t('legal_notice.editor_note') },
    { heading: t('legal_notice.director_heading'), body: t('legal_notice.director_body') },
    { heading: t('legal_notice.hosting_heading'), body: t('legal_notice.hosting_body') },
    { heading: t('legal_notice.domain_heading'), body: t('legal_notice.domain_body') },
    { heading: t('legal_notice.ip_heading'), body: t('legal_notice.ip_body') },
    { heading: t('legal_notice.credits_heading'), body: t('legal_notice.credits_head') },
  ];

  return (
    <dialog
      ref={ref}
      className="legal-dialog"
      aria-labelledby="legal-title"
      // Escape closes the dialog natively; this keeps the parent's state in step.
      onClose={onClose}
      // The dialog fills its own box, so a click that lands on it (not on a child) hit the backdrop.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {open && (
        <>
          <div className="window__bar">
            <span className="window__icons">
              <WindowIcons />
            </span>
            <span id="legal-title" className="window__title">
              {t('legal_notice.title')}
            </span>
            <button type="button" className="window__close" onClick={onClose} aria-label={t('legal_notice.close')}>
              <CloseIcon />
            </button>
          </div>
          <div className="window__body legal-dialog__body">
            <div className="flex flex-col gap-7 text-sm leading-relaxed text-fg-muted sm:text-base">
              {sections.map((s) => (
                <section key={s.heading}>
                  <h2 className="mb-2 text-base text-fg sm:text-lg" style={{ fontFamily: 'var(--font-domine)' }}>
                    {s.heading}
                  </h2>
                  <p>{s.body}</p>
                  {s.note && <p className="mt-2 text-xs text-fg-dim sm:text-sm">{s.note}</p>}
                </section>
              ))}

              <section>
                <h2 className="mb-2 text-base text-fg sm:text-lg" style={{ fontFamily: 'var(--font-domine)' }}>
                  {t('legal_notice.processors_heading')}
                </h2>
                <p>{t('legal_notice.processors_intro')}</p>
                <ul className="mt-2 flex list-inside list-disc flex-col gap-1.5">
                  <li>{t('legal_notice.processor_gtm')}</li>
                  <li>{t('legal_notice.processor_vercel')}</li>
                  <li>{t('legal_notice.processor_cloudflare')}</li>
                  <li>{t('legal_notice.processor_github')}</li>
                </ul>
              </section>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
};

export default LegalDialog;
