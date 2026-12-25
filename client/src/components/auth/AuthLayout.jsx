// The frame of the login page and the pages around it
const AuthLayout = ({ title, description, children }) => (
  <div className="min-h-screen text-zinc-900 flex flex-col md:flex-row">
    <div className="md:w-1/2 p-8 md:p-12 lg:p-16 bg-linear-to-br from-green-50 via-zinc-100 to-emerald-50 dark:bg-none dark:bg-slate-50 border-b md:border-b-0 md:border-r border-zinc-200 flex flex-col justify-between relative overflow-hidden">
      <div className='absolute inset-0 bg-[url("/pattern.webp")] dark:hidden'></div>
      <div className="relative z-10 flex items-center gap-3">
        <img src="/logo.svg" alt="CloudShare Logo" className="max-h-10 " />
        <span className="text-4xl font-medium uppercase text-zinc-900 translate-y-0.75">
          CloudShare
        </span>
      </div>

      <div className="relative z-10 my-12 space-y-6">
        <h1 className="text-5xl font-medium text-zinc-900">
          Secure, Simple & Fast <br />
          <span className="text-green-600"> Cloud Storage</span>
        </h1>
        <p className="text-sm md:text-base text-zinc-600 max-w-md leading-relaxed -mt-1">
          Store your files securely in our drive, organize into folders, share
          with permissions and access anywhere.
        </p>
      </div>

      <div className="relative z-10 text-sm text-zinc-500">
        © 2026 CloudShare. All rights reserved.
      </div>
    </div>

    <div className="md:w-1/2 p-8 md:p-12 lg:p-16 bg-surface flex flex-1 md:flex-none items-center justify-center">
      <div className="w-full max-w-md space-y-6 animate-fade-in">
        <div>
          <h3 className="text-2xl font-medium text-zinc-900 ">{title}</h3>
          <p className="text-sm text-zinc-500 mt-1">{description}</p>
        </div>
        {children}
      </div>
    </div>
  </div>
);

export default AuthLayout;
