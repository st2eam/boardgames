import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shelf-page grid min-h-[60dvh] justify-items-center content-center gap-4 text-center">
      <h1 className="font-heading text-7xl font-bold text-primary-dark">404</h1>
      <p className="text-lg text-stone-500">Page not found / 页面未找到</p>
      <Link
        href="/en"
        className="shelf-button shelf-button-primary"
      >
        Back to Home / 返回首页
      </Link>
    </div>
  );
}
