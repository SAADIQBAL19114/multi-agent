import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Download, LogOut, Users, Filter, Video, Trash2 } from "lucide-react";
import { SurveyData } from "@/types/survey";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
} from "chart.js";
import { Bar, Pie, Doughnut, Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [responses, setResponses] = useState<SurveyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingResponseId, setDeletingResponseId] = useState<string | null>(null);

  // Chart filter state - all charts visible by default
  const [chartFilters, setChartFilters] = useState({
    marital: true,
    gender: true,
    age: true,
    education: true,
    employment: true,
    license: true,
    residence: true,
    origin: true,
    children: true,
    responseTrend: true,
  });

  // track theme by observing <html class="..."> for "dark"
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const update = () => setIsDark(document.documentElement.classList.contains("dark"));
    update();
    const obs = new MutationObserver(() => update());
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    fetchResponses();
  }, []);

   useEffect(() => {
    if (responses && responses.length > 0) {
      console.log("All responses JSON:", JSON.stringify(responses, null, 2));
    }
  }, [responses]);

  const fetchResponses = async () => {
    try {
      // TODO: Replace with actual API endpoint
      const response = await fetch("/api/responses", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch responses");
      }

      const data = await response.json();
      setResponses(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load responses",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      // TODO: Replace with actual API endpoint
      const response = await fetch("/api/download", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to download CSV");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `survey-responses-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Success",
        description: "CSV file downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download CSV",
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    try {
      // TODO: Replace with actual API endpoint
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include",
      });

      toast({
        title: "Success",
        description: "Logged out successfully",
      });

      navigate("/admin/login");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to logout",
        variant: "destructive",
      });
    }
  };

  const handleGoToVideos = () => {
    navigate("/video-recorder/videos");
  };

  const handleDeleteResponse = async (response: SurveyData) => {
    if (!response._id) {
      toast({
        title: "Error",
        description: "Missing response id",
        variant: "destructive",
      });
      return;
    }

    const shouldDelete = window.confirm(
      `Delete response for ${response.email}? This cannot be undone.`
    );
    if (!shouldDelete) return;

    try {
      setDeletingResponseId(response._id);
      const res = await fetch(`/api/responses/${response._id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to delete response");
      }

      setResponses((prev) => prev.filter((item) => item._id !== response._id));
      toast({
        title: "Success",
        description: "Response deleted successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete response",
        variant: "destructive",
      });
    } finally {
      setDeletingResponseId(null);
    }
  };

  // Get theme-aware colors
  const getChartColors = () => {
    if (isDark) {
      return {
        primary: "hsl(186 80% 55%)",
        secondary: "hsl(195 85% 45%)",
        accent: "hsl(172 66% 50%)",
        muted: "hsl(215 20% 65%)",
        background: "hsl(222 47% 11%)",
        text: "hsl(210 40% 98%)",
        border: "hsl(217 33% 18%)",
      };
    }
    return {
      primary: "hsl(195 85% 45%)",
      secondary: "hsl(186 80% 55%)",
      accent: "hsl(172 66% 50%)",
      muted: "hsl(215 16% 47%)",
      background: "hsl(0 0% 100%)",
      text: "hsl(222 47% 11%)",
      border: "hsl(214 32% 91%)",
    };
  };

  const colors = getChartColors();

  // Chart options with theme support
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: colors.text,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        backgroundColor: colors.background,
        titleColor: colors.text,
        bodyColor: colors.text,
        borderColor: colors.border,
        borderWidth: 1,
      },
    },
    scales: {
      x: {
        ticks: {
          color: colors.muted,
        },
        grid: {
          color: colors.border,
        },
      },
      y: {
        ticks: {
          color: colors.muted,
        },
        grid: {
          color: colors.border,
        },
      },
    },
  };

  // Helper function to sort and filter data (remove undefined, sort ascending)
  const processChartData = (
    data: Record<string, number>, 
    sortType?: 'gender' | 'age' | 'marital' | 'education' | 'employment' | 'license' | 'default'
  ) => {
    // Filter out undefined/null keys and values
    const filtered = Object.entries(data).reduce((acc, [key, value]) => {
      const cleanKey = key?.trim();
      if (
        cleanKey && 
        cleanKey !== "undefined" && 
        cleanKey !== "null" && 
        cleanKey !== "" &&
        value !== undefined && 
        value !== null
      ) {
        acc[cleanKey] = value;
      }
      return acc;
    }, {} as Record<string, number>);

    // Helper function to find index in order array (case-insensitive, partial match)
    const findOrderIndex = (value: string, order: string[]): number => {
      const valueLower = value.toLowerCase().trim();
      return order.findIndex(o => valueLower.includes(o.toLowerCase()) || o.toLowerCase().includes(valueLower));
    };

    // Sort keys in ascending order
    const sortedKeys = Object.keys(filtered).sort((a, b) => {
      const aLower = a.toLowerCase().trim();
      const bLower = b.toLowerCase().trim();
      
      if (sortType === 'gender') {
        // For gender: male, female, prefernot, other
        const order = ['male', 'female', 'prefernot', 'other'];
        const aIndex = findOrderIndex(a, order);
        const bIndex = findOrderIndex(b, order);
        
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
      }
      
      if (sortType === 'marital') {
        // For marital: single, married, committed
        const order = ['single', 'married', 'committed'];
        const aIndex = findOrderIndex(a, order);
        const bIndex = findOrderIndex(b, order);
        
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
      }
      
      if (sortType === 'education') {
        // For education: elementary, secondary, diploma, bachelor, master, higher, then phd
        const order = ['elementary', 'secondary', 'diploma', 'bachelor', 'master', 'higher', 'phd'];
        const aIndex = findOrderIndex(a, order);
        const bIndex = findOrderIndex(b, order);
        
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
      }
      
      if (sortType === 'employment') {
        // For employment: student, unemployed, yes, no
        const order = ['student', 'unemployed', 'yes', 'no'];
        const aIndex = findOrderIndex(a, order);
        const bIndex = findOrderIndex(b, order);
        
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
      }
      
      if (sortType === 'license') {
        // For license: yes, no
        const order = ['yes', 'no'];
        const aIndex = findOrderIndex(a, order);
        const bIndex = findOrderIndex(b, order);
        
        if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
        if (aIndex !== -1) return -1;
        if (bIndex !== -1) return 1;
      }
      
      if (sortType === 'age') {
        // Try to extract numbers for age ranges
        const aNum = parseInt(a.match(/\d+/)?.[0] || '0');
        const bNum = parseInt(b.match(/\d+/)?.[0] || '0');
        if (aNum !== bNum) return aNum - bNum;
      }
      
      // Default: alphabetical (case-insensitive)
      return aLower.localeCompare(bLower);
    });

    // Return sorted object
    return sortedKeys.reduce((acc, key) => {
      acc[key] = filtered[key];
      return acc;
    }, {} as Record<string, number>);
  };

  // Process data for charts
  const chartData = useMemo(() => {
    if (!responses || responses.length === 0) return null;

    // 1. Gender Distribution
    const genderDataRaw = responses.reduce((acc, r) => {
      if (r.gender) {
        acc[r.gender] = (acc[r.gender] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 2. Age Distribution
    const ageDataRaw = responses.reduce((acc, r) => {
      if (r.age) {
        acc[r.age] = (acc[r.age] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 3. Education Distribution
    const educationDataRaw = responses.reduce((acc, r) => {
      if (r.education) {
        acc[r.education] = (acc[r.education] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 4. Employment Status
    const employmentDataRaw = responses.reduce((acc, r) => {
      if (r.employed) {
        acc[r.employed] = (acc[r.employed] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 5. License Status
    const licenseDataRaw = responses.reduce((acc, r) => {
      if (r.license) {
        acc[r.license] = (acc[r.license] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 6. Marital Status
    const maritalDataRaw = responses.reduce((acc, r) => {
      if (r.marital) {
        acc[r.marital] = (acc[r.marital] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 7. Country of Residency
    const residenceDataRaw = responses.reduce((acc, r) => {
      if (r.residence) {
        acc[r.residence] = (acc[r.residence] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 8. Country of Origin
    const originDataRaw = responses.reduce((acc, r) => {
      if (r.origin) {
        acc[r.origin] = (acc[r.origin] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 9. Children
    const childrenDataRaw = responses.reduce((acc, r) => {
      if (r.children) {
        acc[r.children] = (acc[r.children] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    // 10. Cross vs Wait vs Walk vs Look Trend Across Questions
    const crossWaitTrend = Array.from({ length: 12 }, (_, i) => {
      const qKey = `q${i + 1}` as keyof SurveyData;
      const crossCount = responses.filter((r) => {
        const answer = r[qKey] as string;
        return answer && answer === "Cross";
      }).length;
      const waitCount = responses.filter((r) => {
        const answer = r[qKey] as string;
        return answer && answer === "Wait";
      }).length;
      const walkCount = responses.filter((r) => {
        const answer = r[qKey] as string;
        return answer && answer === "Walk";
      }).length;
      const lookCount = responses.filter((r) => {
        const answer = r[qKey] as string;
        return answer && answer === "Look";
      }).length;
      return { cross: crossCount, wait: waitCount, walk: walkCount, look: lookCount };
    });

    return {
      gender: processChartData(genderDataRaw, 'gender'),
      age: processChartData(ageDataRaw, 'age'),
      education: processChartData(educationDataRaw, 'education'),
      employment: processChartData(employmentDataRaw, 'employment'),
      license: processChartData(licenseDataRaw, 'license'),
      marital: processChartData(maritalDataRaw, 'marital'),
      residence: processChartData(residenceDataRaw, 'default'),
      origin: processChartData(originDataRaw, 'default'),
      children: processChartData(childrenDataRaw, 'default'),
      crossWaitTrend,
    };
  }, [responses]);

  // Helper to generate distinct colors for many items (e.g., countries)
  const generateDistinctColors = (count: number) => {
    const colorPalette: string[] = [];
    const hueStep = 360 / count;
    
    for (let i = 0; i < count; i++) {
      const hue = (i * hueStep) % 360;
      // Vary saturation and lightness for better distinction
      const saturation = 60 + (i % 3) * 15; // 60-90%
      const lightness = 45 + (i % 4) * 10; // 45-75%
      colorPalette.push(`hsl(${hue} ${saturation}% ${lightness}%)`);
    }
    
    return colorPalette;
  };

  // Helper to create pie chart data (data is already sorted)
  const createPieData = (data: Record<string, number>, label: string, useDistinctColors = false) => {
    const labels = Object.keys(data);
    const values = Object.values(data);
    const backgroundColor = useDistinctColors 
      ? generateDistinctColors(labels.length)
      : [
          colors.primary,
          colors.secondary,
          colors.accent,
          "hsl(160 60% 45%)",
          "hsl(148 55% 40%)",
        ].slice(0, labels.length);
    
    return {
      labels,
      datasets: [
        {
          label,
          data: values,
          backgroundColor,
          borderColor: colors.border,
          borderWidth: 2,
        },
      ],
    };
  };

  // Helper to create bar chart data (data is already sorted)
  const createBarData = (data: Record<string, number>, label: string) => {
    const labels = Object.keys(data);
    const values = Object.values(data);
    return {
      labels,
      datasets: [
        {
          label,
          data: values,
          backgroundColor: colors.primary,
          borderColor: colors.secondary,
          borderWidth: 2,
        },
      ],
    };
  };


  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleGoToVideos}>
              <Video className="mr-2 h-4 w-4" />
              Videos
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
            <div className="flex items-center gap-1 bg-card/60 dark:bg-card/70 px-2 py-0.5 rounded-full shadow-sm hover:scale-105 transition-transform h-7">
              <div className="w-6 h-6 flex items-center justify-center">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      </div>



      <div className="container mx-auto px-4 py-8">
        {/* Summary Card */}
        <div className="grid gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Responses</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{responses.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Chart Filters */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Chart Filters
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setChartFilters({
                      marital: true,
                      gender: true,
                      age: true,
                      education: true,
                      employment: true,
                      license: true,
                      residence: true,
                      origin: true,
                      children: true,
                      responseTrend: true,
                    });
                  }}
                >
                  Select All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setChartFilters({
                      marital: false,
                      gender: false,
                      age: false,
                      education: false,
                      employment: false,
                      license: false,
                      residence: false,
                      origin: false,
                      children: false,
                      responseTrend: false,
                    });
                  }}
                >
                  Deselect All
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-marital"
                  checked={chartFilters.marital}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, marital: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-marital" className="cursor-pointer">
                  Marital Status
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-gender"
                  checked={chartFilters.gender}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, gender: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-gender" className="cursor-pointer">
                  Gender
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-age"
                  checked={chartFilters.age}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, age: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-age" className="cursor-pointer">
                  Age
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-education"
                  checked={chartFilters.education}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, education: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-education" className="cursor-pointer">
                  Education
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-employment"
                  checked={chartFilters.employment}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, employment: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-employment" className="cursor-pointer">
                  Employment
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-license"
                  checked={chartFilters.license}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, license: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-license" className="cursor-pointer">
                  License
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-residence"
                  checked={chartFilters.residence}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, residence: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-residence" className="cursor-pointer">
                  Country of Residency
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-origin"
                  checked={chartFilters.origin}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, origin: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-origin" className="cursor-pointer">
                  Country of Origin
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-children"
                  checked={chartFilters.children}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, children: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-children" className="cursor-pointer">
                  Children
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="filter-responseTrend"
                  checked={chartFilters.responseTrend}
                  onCheckedChange={(checked) =>
                    setChartFilters((prev) => ({ ...prev, responseTrend: checked as boolean }))
                  }
                />
                <Label htmlFor="filter-responseTrend" className="cursor-pointer">
                  Response Trend
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Charts Section */}
        {loading ? (
          <div className="text-center py-8">Loading responses...</div>
        ) : responses.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No responses yet
          </div>
        ) : chartData ? (
          <>
            {/* Overall Response Analysis */}
            <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-3">
              {/* Chart 1: Marital Status */}
              {chartFilters.marital && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Marital Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Doughnut
                      data={createPieData(chartData.marital, "Marital Status")}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            ...chartOptions.plugins.legend,
                            position: "bottom",
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 2: Gender Distribution */}
              {chartFilters.gender && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Gender Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Pie
                      data={createPieData(chartData.gender, "Gender")}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            ...chartOptions.plugins.legend,
                            position: "bottom",
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 3: Age Distribution */}
              {chartFilters.age && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Age Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Bar
                      data={createBarData(chartData.age, "Age Groups")}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            display: false,
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 4: Education Distribution */}
              {chartFilters.education && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Education Level</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Bar
                      data={createBarData(chartData.education, "Education")}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            display: false,
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 5: Employment Status */}
              {chartFilters.employment && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Employment Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Pie
                      data={createPieData(chartData.employment, "Employment")}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            ...chartOptions.plugins.legend,
                            position: "bottom",
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 6: License Status */}
              {chartFilters.license && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">License Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Doughnut
                      data={createPieData(chartData.license, "License")}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            ...chartOptions.plugins.legend,
                            position: "bottom",
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 7: Children */}
              {chartFilters.children && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Children</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Bar
                      data={createBarData(chartData.children, "Children")}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            display: false,
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 8: Country of Residency */}
              {chartFilters.residence && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Country of Residency</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Pie
                      data={createPieData(chartData.residence, "Residency", true)}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            ...chartOptions.plugins.legend,
                            position: "bottom",
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              {/* Chart 9: Country of Origin */}
              {chartFilters.origin && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Country of Origin</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <Pie
                      data={createPieData(chartData.origin, "Origin", true)}
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: {
                            ...chartOptions.plugins.legend,
                            position: "bottom",
                          },
                        },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
              )}

              
            </div>

            {/* Cross vs Wait vs Walk vs Look Trend Across All Questions */}
            {chartFilters.responseTrend && (
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Response Trend Across All Questions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[400px]">
                  <Bar
                    data={{
                      labels: Array.from({ length: 12 }, (_, i) => `Q${i + 1}`),
                      datasets: [
                        {
                          label: "Cross",
                          data: chartData.crossWaitTrend.map((d) => d.cross),
                          backgroundColor: colors.primary,
                          borderColor: colors.primary,
                          borderWidth: 1,
                        },
                        {
                          label: "Wait",
                          data: chartData.crossWaitTrend.map((d) => d.wait),
                          backgroundColor: colors.secondary,
                          borderColor: colors.secondary,
                          borderWidth: 1,
                        },
                        {
                          label: "Walk",
                          data: chartData.crossWaitTrend.map((d) => d.walk),
                          backgroundColor: "hsl(280 70% 50%)",
                          borderColor: "hsl(280 70% 50%)",
                          borderWidth: 1,
                        },
                        {
                          label: "Look",
                          data: chartData.crossWaitTrend.map((d) => d.look),
                          backgroundColor: "hsl(160 60% 45%)",
                          borderColor: "hsl(160 60% 45%)",
                          borderWidth: 1,
                        },
                      ],
                    }}
                    options={{
                      ...chartOptions,
                      plugins: {
                        ...chartOptions.plugins,
                        legend: {
                          ...chartOptions.plugins.legend,
                          position: "bottom",
                        },
                      },
                    }}
                  />
                </div>
              </CardContent>
            </Card>
            )}

          </>
        ) : null}

        {/* Data Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Survey Responses</CardTitle>
            <Button onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Loading responses...</div>
            ) : responses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No responses yet
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>email</TableHead>
                      <TableHead>residence</TableHead>
                      <TableHead>origin</TableHead>
                      <TableHead>gender</TableHead>
                      <TableHead>age</TableHead>
                      <TableHead>education</TableHead>
                      <TableHead>marital</TableHead>
                      <TableHead>children</TableHead>
                      <TableHead>employed</TableHead>
                      <TableHead>license</TableHead>
                      <TableHead>q1</TableHead>
                      <TableHead>q2</TableHead>
                      <TableHead>q3</TableHead>
                      <TableHead>q4</TableHead>
                      <TableHead>q5</TableHead>
                      <TableHead>q6</TableHead>
                      <TableHead>q7</TableHead>
                      <TableHead>q8</TableHead>
                      <TableHead>q9</TableHead>
                      <TableHead>q10</TableHead>
                      <TableHead>q11</TableHead>
                      <TableHead>q12</TableHead>
                      <TableHead>actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {responses.map((response, index) => (
                      <TableRow key={response._id ?? index}>
                        <TableCell className="font-medium">{response.email}</TableCell>
                        <TableCell>{response.residence}</TableCell>
                        <TableCell>{response.origin}</TableCell>
                        <TableCell>{response.gender}</TableCell>
                        <TableCell>{response.age}</TableCell>
                        <TableCell>{response.education}</TableCell>
                        <TableCell>{response.marital}</TableCell>
                        <TableCell>{response.children}</TableCell>
                        <TableCell>{response.employed}</TableCell>
                        <TableCell>{response.license}</TableCell>
                        <TableCell>{response.q1}</TableCell>
                        <TableCell>{response.q2}</TableCell>
                        <TableCell>{response.q3}</TableCell>
                        <TableCell>{response.q4}</TableCell>
                        <TableCell>{response.q5}</TableCell>
                        <TableCell>{response.q6}</TableCell>
                        <TableCell>{response.q7}</TableCell>
                        <TableCell>{response.q8}</TableCell>
                        <TableCell>{response.q9}</TableCell>
                        <TableCell>{response.q10}</TableCell>
                        <TableCell>{response.q11}</TableCell>
                        <TableCell>{response.q12}</TableCell>
                        <TableCell>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteResponse(response)}
                            disabled={!response._id || deletingResponseId === response._id}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            {deletingResponseId === response._id ? "Deleting..." : "Delete"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
