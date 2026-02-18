import SignInButton from './SignInButton';

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fffefc]">
      <div className="max-w-sm w-full mx-4">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-semibold text-[#14120f] mb-2">
            The Commenda Cassino
          </h1>
          <p className="text-sm text-[#575760]">
            Internal prediction markets and token game
          </p>
        </div>

        <div className="border border-[#e4e5e7] rounded-[8px] p-6 bg-white">
          <p className="text-sm text-[#575760] text-center mb-5">
            Sign in with your <strong className="text-[#14120f]">@commenda.io</strong> account
          </p>
          <SignInButton />
        </div>

        <p className="text-xs text-center text-[#575760] mt-4">
          Access restricted to @commenda.io email addresses
        </p>
      </div>
    </div>
  );
}
