import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="about-page">
      <section className="hero about-hero">
        <div className="hero-copy">
          <span className="eyebrow">عن المحمصة</span>
          <h1>دلّة… حكاية قهوة تبدأ من الحبّة</h1>
          <p>
            بدأت دلّة كمحمصة صغيرة في الإسكندرية عام ٢٠٢٤، بفكرة واحدة: أن يشرب الناس قهوة تعرف تاريخ تحميصها.
            نشتري حبوباً موسمية من مزارع صغيرة، نحمّصها أسبوعياً على دفعات محدودة، ونبيعها طازجة.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="button button-primary">
              جرّب قهوتنا
            </Link>
            <Link to="/shop?category=gifts" className="button button-ghost">
              حزم الهدايا
            </Link>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-arch">
            <img src="/img/roastery.jpg" alt="محمصة دلّة" />
          </div>
        </div>
      </section>

      <section className="brew-guide">
        <div className="brew-step">
          <span>٠١</span>
          <h3>الاختيار</h3>
          <p>نتذوق عينات من كل محصول قبل الشراء، ونختار فقط ما يستحق أن يوضع على الرف.</p>
        </div>
        <div className="brew-step">
          <span>٠٢</span>
          <h3>التحميص</h3>
          <p>تحميص على دفعات ١٢ كجم، بمنحنى تحميص مسجّل لكل محصول لضمان التكرار.</p>
        </div>
        <div className="brew-step">
          <span>٠٣</span>
          <h3>التغليف</h3>
          <p>تغليف بصمام أحادي الاتجاه، وتاريخ تحميص مطبوع لا ملصق لاحق.</p>
        </div>
      </section>

      <section className="story-band">
        <div className="story-media">
          <img src="/img/beans.jpg" alt="أكياس قهوة" />
        </div>
        <div className="story-copy">
          <span className="eyebrow eyebrow-light">قيمنا</span>
          <h2>شفافية في كل كيس</h2>
          <ul className="story-list">
            <li>نذكر المصدر ودرجة التحميص وتاريخ التحميص على كل منتج.</li>
            <li>نشتري من المزارع مباشرة عبر مستوردين متخصصين.</li>
            <li>لا نبيع قهوة مضت على تحميصها أكثر من ٤ أسابيع.</li>
          </ul>
          <Link to="/shop" className="button button-light">
            تسوّق الآن
          </Link>
        </div>
      </section>
    </div>
  );
}
