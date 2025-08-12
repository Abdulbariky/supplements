import Loading from '@/components/ui/Loading';

export default function LoadingPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4">
      <Loading size="lg" text="Loading..." />
    </div>
  );
}