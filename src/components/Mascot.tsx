import mascot from "../assets/pathwise-mascot.png";

interface MascotProps {
  /** Design class that sizes the bear: "auth-mascot", "cta-mascot"… */
  className: string;
  /** Empty when the image is decorative. */
  alt?: string;
}

const Mascot = ({ className, alt = "" }: MascotProps) => (
  <img className={className} src={mascot} width={960} height={579} alt={alt} />
);

export default Mascot;
