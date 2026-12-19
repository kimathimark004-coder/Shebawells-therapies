import { siteContent } from "@sheba/shared";
import { isVisible } from "@/lib/content";

function phoneLinks(label: string) {
  return label
    .split(/\s+or\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((display) => ({ display, href: `tel:${display.replace(/[\s()-]/g, "")}` }));
}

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
          {contacts.map((contact) => {
            const links = phoneLinks(contact.number);
            return (
              <li key={contact.name}>
                {contact.name}:{" "}
                {links.map((item, idx) => (
                  <span key={item.href}>
                    {idx > 0 && " or "}
                    <a href={item.href}>{item.display}</a>
                  </span>
                ))}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
