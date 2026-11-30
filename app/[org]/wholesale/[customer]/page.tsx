import Friendly from "../../[customer]/page";

/** Same as /<business>/<customer> — also the target of <business domain>/wholesale/<customer>. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Wholesale ordering", robots: { index: false, follow: false } };
export default Friendly;
