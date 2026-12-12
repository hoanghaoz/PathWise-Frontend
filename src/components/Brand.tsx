import { Link } from "react-router-dom";

import logo from "../assets/pathwise-logo.png";

interface BrandProps {
  to: string;
  admin?: boolean;
}

/** Logo: the PathWise bear (head and hoodie) + the "PathWise" wordmark. */
const Brand = ({ to, admin = false }: BrandProps) => (
  <Link className="brand" to={to} aria-label="PathWise — trang chính">
    <img className="brand-mark" src={logo} width={256} height={256} alt="" />
    <span className="wordmark" aria-hidden="true">
      <span className="wm-path">Path</span>
      <span className="wm-wise">Wise</span>
    </span>
    {admin && <small>Admin</small>}
  </Link>
);

export default Brand;
