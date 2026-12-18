import { siteContent } from "@sheba/shared";
import { isVisible } from "@/lib/content";

export function UrgentSupport() {
  const support = siteContent.urgentSupport;
  const contacts = support.contacts.filter((contact) => contact.verified);
  if (!isVisible(support.status) || !support.verified) return null;

  return (
    <aside className="urgent-support" aria-labelledby="urgent-support-heading">
      <h2 id="urgent-support-heading">If you need help right now</h2>
      <p>{support.message}</p>
      {contacts.length > 0 && (
        <ul>
          {contacts.map((contact) => (
            <li key={contact.name}>
              {contact.name}: <a href={`tel:${contact.number}`}>{contact.number}</a>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
