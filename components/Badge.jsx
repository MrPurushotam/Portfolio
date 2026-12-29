const STYLES = {
  one: "bg-blue-600 text-white",
  two: "bg-emerald-700 text-white",
  three: "bg-violet-600 text-white",
  four: "bg-orange-700 text-white",
  outline: "border border-gray-300 text-gray-700 dark:border-gray-600 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800",
  active: "border border-rose-600 bg-rose-600 text-white",
};

const Badge = ({ text, type = "outline", count = 0, active = false, className = "", onClick, ...props }) => {
  const Tag = onClick ? "button" : "div";
  const buttonProps = onClick ? { type: "button", onClick, "aria-pressed": active } : {};

  return (
    <Tag
      className={`px-2 py-0.5 rounded-md ${STYLES[active ? "active" : type] || ""} ${onClick ? "cursor-pointer" : ""} select-none flex items-center gap-1 transition-colors duration-200 ${className}`}
      {...buttonProps}
      {...props}
    >
      <span className="text-sm md:text-base font-medium">
        {text}
      </span>
      {count > 0 && (
        <span className="inline-flex justify-center items-center min-w-[1rem] h-4 px-0.5 rounded-full bg-white text-black font-medium text-xs">
          {count}
        </span>
      )}
    </Tag>
  );
};

export default Badge;
