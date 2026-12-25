/** The opening of an inner page: one sentence that carries the page, and one that supports it. */
export const Head = ({ title, text, children }) => <header class="head night"><div class="wrap"><h1>{title}</h1>{text && <p>{text}</p>}{children}</div></header>;
