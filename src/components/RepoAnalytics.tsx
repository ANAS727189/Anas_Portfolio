"use client";
import React, { useState } from "react";
import {
  Code, Star, Calendar, Package, Activity, Zap, Award, Target
} from "lucide-react";
import { LazyCategoryBar, LazyLanguagePie, LazyTimelineLine } from "@/components/charts/LazyCharts";
import type { LanguageSlice } from "@/components/charts/LanguagePieChart";

export interface RepoAnalyticsProps {
  summary: {
    totalRepos: number;
    languageCount: number;
    totalStars: number;
    recentlyActive: number;
    topRepo: { name: string; stars: number };
    avgStarsPerRepo: string;
    totalSize: number;
  };
  languageChartData: LanguageSlice[];
  filteredCategories: { name: string; count: number; percentage: number; color: string }[];
  timelineChartData: { year: string; count: number }[];
}

export default function RepoAnalytics({
  summary,
  languageChartData,
  filteredCategories,
  timelineChartData,
}: RepoAnalyticsProps) {
  const [activeView, setActiveView] = useState<'languages' | 'categories' | 'timeline'>('languages');
  const languageTotal = languageChartData.reduce((acc, curr) => acc + curr.value, 0);

  const stats = [
    {
      value: summary.totalRepos,
      label: "Total Projects",
      icon: <Package className="w-4 h-4" />,
      color: "text-blue-500"
    },
    {
      value: summary.languageCount,
      label: "Languages",
      icon: <Code className="w-4 h-4" />,
      color: "text-green-500"
    },
    {
      value: summary.totalStars,
      label: "Total Stars",
      icon: <Star className="w-4 h-4" />,
      color: "text-yellow-500"
    },
    {
      value: summary.recentlyActive,
      label: "Active (30d)",
      icon: <Activity className="w-4 h-4" />,
      color: "text-purple-500"
    }
  ];

  const additionalStats = [
    {
      label: "Top Repository",
      value: summary.topRepo.name,
      subValue: `${summary.topRepo.stars} stars`,
      icon: <Award className="w-4 h-4" />,
      color: "text-orange-500"
    },
    {
      label: "Average Stars",
      value: summary.avgStarsPerRepo,
      subValue: "per repository",
      icon: <Target className="w-4 h-4" />,
      color: "text-pink-500"
    },
    {
      label: "Total Size",
      value: `${(summary.totalSize / 1024).toFixed(1)}MB`,
      subValue: "codebase size",
      icon: <Zap className="w-4 h-4" />,
      color: "text-indigo-500"
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header with Stats */}
      <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
        <div className="bg-white dark:bg-black rounded-2xl p-8 shadow-md dark:shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h4 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Repository Analytics
              </h4>
              <p className="text-gray-600 dark:text-gray-400">
                Comprehensive overview of your coding portfolio and technology stack
              </p>
            </div>
            
            {/* View Toggle */}
            <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 mt-4 sm:mt-0">
              {(['languages', 'categories', 'timeline'] as const).map((view) => (
                <button
                  key={view}
                  onClick={() => setActiveView(view)}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors capitalize ${
                    activeView === view
                      ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {view}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {stats.map((stat, index) => (
              <div key={index} className="bg-gray-50 dark:bg-black rounded-lg p-4">
                <div className={`${stat.color} flex items-center gap-2 mb-1`}>
                  {stat.icon}
                  <span className="text-xl font-bold">{stat.value}</span>
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Additional Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {additionalStats.map((stat, index) => (
              <div key={index} className="bg-gray-50 dark:bg-black rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={stat.color}>{stat.icon}</span>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {stat.label}
                  </span>
                </div>
                <div className="text-lg font-bold text-gray-900 dark:text-white">
                  {stat.value}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {stat.subValue}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Content Based on Active View */}
      {activeView === 'languages' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Language Distribution Chart */}
          <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
            <div className="bg-white dark:bg-black rounded-2xl p-6 shadow-md dark:shadow-none h-full">
              <div className="flex items-center gap-2 mb-6">
                <Code className="w-5 h-5 text-blue-500" />
                <h4 className="text-xl font-semibold text-gray-900 dark:text-white">Language Distribution</h4>
              </div>
              <div className="h-64 relative">
                <LazyLanguagePie data={languageChartData.slice(0, 8)} total={languageTotal} />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">{summary.languageCount}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Languages</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Languages by Stars */}
          <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
            <div className="bg-white dark:bg-black rounded-2xl p-6 shadow-md dark:shadow-none h-full">
              <div className="flex items-center gap-2 mb-6">
                <Star className="w-5 h-5 text-yellow-500" />
                <h4 className="text-xl font-semibold text-gray-900 dark:text-white">Top Languages by Impact</h4>
              </div>
              <div className="space-y-4">
                {languageChartData.slice(0, 6).map((lang, index) => {
                  const percentage = ((lang.value / languageTotal) * 100).toFixed(1);
                  return (
                    <div key={lang.name} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-black rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-gray-400 dark:text-gray-500 w-6">
                            #{index + 1}
                          </span>
                          <div className="w-4 h-4 rounded-full" style={{ backgroundColor: lang.color }} />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{lang.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {lang.value} repos • {lang.stars} stars
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-gray-900 dark:text-white">{percentage}%</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeView === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Technology Categories Chart */}
          <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
            <div className="bg-white dark:bg-black rounded-2xl p-6 shadow-md dark:shadow-none h-full">
              <div className="flex items-center gap-2 mb-6">
                <Package className="w-5 h-5 text-purple-500" />
                <h4 className="text-xl font-semibold text-gray-900 dark:text-white">Technology Categories</h4>
              </div>
              <div className="h-64">
                <LazyCategoryBar data={filteredCategories} />
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
            <div className="bg-white dark:bg-black rounded-2xl p-6 shadow-md dark:shadow-none h-full">
              <div className="flex items-center gap-2 mb-6">
                <Target className="w-5 h-5 text-green-500" />
                <h4 className="text-xl font-semibold text-gray-900 dark:text-white">Category Breakdown</h4>
              </div>
              <div className="space-y-4">
                {filteredCategories.map((category, index) => (
                  <div key={category.name} className="p-4 bg-gray-50 dark:bg-black rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                        <span className="font-medium text-gray-900 dark:text-white">{category.name}</span>
                      </div>
                      <span className="text-lg font-bold text-gray-900 dark:text-white">
                        {category.percentage.toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {category.count} repositories
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full transition-all duration-500" 
                        style={{ 
                          backgroundColor: category.color, 
                          width: `${category.percentage}%` 
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeView === 'timeline' && (
        <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
          <div className="bg-white dark:bg-black rounded-2xl p-6 shadow-md dark:shadow-none">
            <div className="flex items-center gap-2 mb-6">
              <Calendar className="w-5 h-5 text-blue-500" />
              <h4 className="text-xl font-semibold text-gray-900 dark:text-white">Repository Creation Timeline</h4>
            </div>
            <div className="h-64">
              <LazyTimelineLine data={timelineChartData} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
