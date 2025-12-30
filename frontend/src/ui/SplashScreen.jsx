import splash from "../assets/splash.jpg";

export function SplashScreen({ visible = true }) {
  return (
    <div className={`splash ${visible ? "splash--visible" : "splash--hidden"}`}>
      <div className="splash__bg" style={{ backgroundImage: `url(${splash})` }} />
    </div>
  );
}
