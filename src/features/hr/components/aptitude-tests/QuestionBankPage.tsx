"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import DataTable from "@/components/Table/DataTable";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import EditIcon from "@/components/icons/EditIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import { usePaged } from "@/hooks/usePaged";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Card from "@/components/Card";
import {
  useGetTestQuestions,
  useDeleteTestQuestion,
} from "@/features/hr/controllers/aptitudeTestController";
import { Loading } from "@/components/Loading";
import { Plus, Search, Upload, BookOpen } from "lucide-react";
import { TestQuestion } from "@/features/hr/types";
import CreateQuestionDialog from "./CreateQuestionDialog";
import EditQuestionDialog from "./EditQuestionDialog";
import BulkUploadQuestionsDialog from "./BulkUploadQuestionsDialog";
import { formatLabel } from "@/utils/formatLabel";

const QuestionBankPage = ({ embedded = false }: { embedded?: boolean }) => {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showBulkUploadDialog, setShowBulkUploadDialog] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<TestQuestion | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [questionToDelete, setQuestionToDelete] = useState<TestQuestion | null>(null);

  const { data: questionsData, isLoading } = useGetTestQuestions(true);
  const deleteQuestion = useDeleteTestQuestion();

  // List endpoints return paginated response directly
  const allQuestions = Array.isArray(questionsData?.results)
    ? questionsData.results
    : Array.isArray(questionsData?.data?.results)
    ? questionsData.data.results
    : Array.isArray(questionsData?.data)
    ? questionsData.data
    : [];

  // Filter questions
  const questions = allQuestions.filter((q: TestQuestion) => {
    const matchesSearch = q.question_text
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || q.question_type === filterType;
    const matchesCategory = filterCategory === "all" || q.category === filterCategory;
    return matchesSearch && matchesType && matchesCategory;
  });

  const handleEdit = (question: TestQuestion) => {
    setSelectedQuestion(question);
    setShowEditDialog(true);
  };

  const confirmDelete = async () => {
    if (!questionToDelete) return;
    try {
      await deleteQuestion.mutateAsync(questionToDelete.id);
      toast.success("Question deleted");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || "Could not delete the question");
    } finally {
      setQuestionToDelete(null);
    }
  };

  const getQuestionTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      MULTIPLE_CHOICE: "bg-blue-50 text-blue-500",
      TRUE_FALSE: "bg-green-50 text-green-500",
      SHORT_ANSWER: "bg-yellow-50 text-yellow-500",
      ESSAY: "bg-purple-50 text-purple-500",
    };
    return (
      <Badge className={`p-1 rounded-lg whitespace-nowrap ${colors[type] || "bg-gray-50 text-gray-500"}`}>
        {formatLabel(type, "")}
      </Badge>
    );
  };

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      TECHNICAL: "bg-blue-50 text-blue-500",
      ANALYTICAL: "bg-purple-50 text-purple-500",
      COMMUNICATION: "bg-green-50 text-green-500",
      GENERAL_KNOWLEDGE: "bg-yellow-50 text-yellow-500",
      BEHAVIORAL: "bg-pink-50 text-pink-500",
    };
    return (
      <Badge className={`p-1 rounded-lg whitespace-nowrap ${colors[category] || "bg-gray-50 text-gray-500"}`}>
        {formatLabel(category, "")}
      </Badge>
    );
  };

  const { pageRows, pagination } = usePaged<TestQuestion>(questions);

  const columns: ColumnDef<TestQuestion>[] = [
    {
      header: "Question",
      id: "question",
      size: 420,
      cell: ({ row }) => {
        const question = row.original;
        return (
          <div className="max-w-md">
            <p className="line-clamp-2 font-medium text-black dark:text-white">{question.question_text}</p>
            {question.question_type === "MULTIPLE_CHOICE" && question.options && (
              <p className="text-xs text-muted-foreground mt-1">
                {Array.isArray(question.options)
                  ? `${question.options.length} options`
                  : "Multiple choice"}
              </p>
            )}
          </div>
        );
      },
    },
    {
      header: "Type",
      id: "type",
      cell: ({ row }) => getQuestionTypeBadge(row.original.question_type),
    },
    {
      header: "Category",
      id: "category",
      cell: ({ row }) => getCategoryBadge(row.original.category),
    },
    {
      header: "Marks",
      id: "marks",
      size: 80,
      cell: ({ row }) => <p className="whitespace-nowrap">{row.original.marks} pts</p>,
    },
    {
      header: "Created",
      id: "created",
      size: 110,
      cell: ({ row }) => (
        <p className="text-sm text-muted-foreground whitespace-nowrap">
          {row.original.created_datetime
            ? new Date(row.original.created_datetime).toLocaleDateString()
            : "-"}
        </p>
      ),
    },
    {
      header: "",
      id: "actions",
      size: 70,
      cell: ({ row }) => (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" className="flex gap-2 py-6" aria-label="Question actions">
              <MoreOptionsHorizontalIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-fit">
            <div className="flex flex-col items-start justify-between gap-1">
              <Button
                className="w-full flex items-center justify-start gap-2"
                variant="ghost"
                onClick={() => handleEdit(row.original)}
              >
                <EditIcon />
                Edit
              </Button>
              <Button
                className="w-full flex items-center justify-start gap-2 text-red-500"
                variant="ghost"
                disabled={deleteQuestion.isPending}
                onClick={() => setQuestionToDelete(row.original)}
              >
                <DeleteIcon />
                Delete
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          {embedded ? (
            <h2 className="text-xl font-semibold">Question library</h2>
          ) : (
            <h1 className="text-3xl font-bold">Question Bank</h1>
          )}
          <p className="text-muted-foreground mt-1">
            Every question written for an AHNi test is kept here so it can be reused in later tests.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowBulkUploadDialog(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Bulk Upload
          </Button>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Question
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <BookOpen className="w-4 h-4" />
            <span className="text-sm">Total Questions</span>
          </div>
          <p className="text-2xl font-semibold">{allQuestions.length}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <span className="text-sm">Multiple Choice</span>
          </div>
          <p className="text-2xl font-semibold">
            {allQuestions.filter((q: TestQuestion) => q.question_type === "MULTIPLE_CHOICE").length}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <span className="text-sm">True/False</span>
          </div>
          <p className="text-2xl font-semibold">
            {allQuestions.filter((q: TestQuestion) => q.question_type === "TRUE_FALSE").length}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <span className="text-sm">Essay/Short Answer</span>
          </div>
          <p className="text-2xl font-semibold">
            {
              allQuestions.filter(
                (q: TestQuestion) =>
                  q.question_type === "ESSAY" || q.question_type === "SHORT_ANSWER"
              ).length
            }
          </p>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search questions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="MULTIPLE_CHOICE">Multiple Choice</SelectItem>
              <SelectItem value="TRUE_FALSE">True/False</SelectItem>
              <SelectItem value="SHORT_ANSWER">Short Answer</SelectItem>
              <SelectItem value="ESSAY">Essay</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="TECHNICAL">Technical</SelectItem>
              <SelectItem value="ANALYTICAL">Analytical</SelectItem>
              <SelectItem value="COMMUNICATION">Communication</SelectItem>
              <SelectItem value="GENERAL_KNOWLEDGE">General Knowledge</SelectItem>
              <SelectItem value="BEHAVIORAL">Behavioral</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Questions Table */}
      <Card className="p-0">
        {isLoading ? (
          <div className="p-12">
            <Loading />
          </div>
        ) : questions.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50 text-muted-foreground" />
            <p className="text-lg font-medium mb-2">
              {searchTerm || filterType !== "all" || filterCategory !== "all"
                ? "No questions found"
                : "No questions in question bank"}
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              {searchTerm || filterType !== "all" || filterCategory !== "all"
                ? "Try adjusting your filters"
                : "Create your first question to get started"}
            </p>
            {!searchTerm && filterType === "all" && filterCategory === "all" && (
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create First Question
              </Button>
            )}
          </div>
        ) : (
          <div className="p-4">
            <DataTable data={pageRows} columns={columns} pagination={pagination} />
          </div>
        )}
      </Card>

      {/* Dialogs */}
      <CreateQuestionDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
      />
      {selectedQuestion && (
        <EditQuestionDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          question={selectedQuestion}
        />
      )}
      <BulkUploadQuestionsDialog
        open={showBulkUploadDialog}
        onOpenChange={setShowBulkUploadDialog}
      />
      <ConfirmationDialog
        open={!!questionToDelete}
        title="Delete this question?"
        description="This question will be removed from the question bank. This can't be undone."
        loading={deleteQuestion.isPending}
        onCancel={() => setQuestionToDelete(null)}
        onOk={confirmDelete}
      />
    </div>
  );
};

export default QuestionBankPage;
