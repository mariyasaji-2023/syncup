export default function FeedCard({ feed, isNew = false }) {
  const date = new Date(feed.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border p-5 transition-all duration-500 ${
        isNew ? 'border-indigo-400 shadow-indigo-100 shadow-md' : 'border-gray-100'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="text-gray-900 font-semibold text-lg leading-snug">{feed.title}</h3>
        {isNew && (
          <span className="shrink-0 text-xs bg-indigo-100 text-indigo-700 font-medium px-2 py-0.5 rounded-full">
            New
          </span>
        )}
      </div>
      <p className="text-gray-600 text-sm leading-relaxed mb-4">{feed.content}</p>
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span className="font-medium text-gray-500">{feed.author}</span>
        <span>{date}</span>
      </div>
    </div>
  );
}
