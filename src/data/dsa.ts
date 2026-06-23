export interface Question {
  id: number;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  category: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  hint: string;
}

export const dsaQuestions: Question[] = [
  // Arrays (10)
  { id: 1, title: "Find Maximum in Array", difficulty: "Easy", category: "Arrays", question: "Time complexity to find max in an unsorted array of size n?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], correctAnswer: 2, explanation: "Must scan every element once.", hint: "You need to look at every element." },
  { id: 2, title: "Two Sum", difficulty: "Easy", category: "Arrays", question: "Most efficient way to find two numbers summing to target?", options: ["Nested loops O(n²)", "Sort + two pointers", "Hash map O(n)", "Recursion"], correctAnswer: 2, explanation: "Hash map allows O(n) lookup of complement.", hint: "Store seen numbers." },
  { id: 3, title: "Reverse Array", difficulty: "Easy", category: "Arrays", question: "Space complexity of in-place reversal?", options: ["O(n)", "O(1)", "O(log n)", "O(n²)"], correctAnswer: 1, explanation: "Only swap with constant extra variables.", hint: "Swap from both ends." },
  { id: 4, title: "Kadane's Algorithm", difficulty: "Medium", category: "Arrays", question: "Kadane's algorithm solves which problem?", options: ["Max subarray sum", "Longest palindrome", "Median", "Matrix chain"], correctAnswer: 0, explanation: "Classic O(n) max-subarray sum algorithm.", hint: "It's about subarrays." },
  { id: 5, title: "Rotate Array", difficulty: "Medium", category: "Arrays", question: "Best space complexity to rotate by k?", options: ["O(n)", "O(k)", "O(1)", "O(log n)"], correctAnswer: 2, explanation: "Reverse-reverse-reverse trick is O(1) space.", hint: "Three reversals." },
  { id: 6, title: "Merge Sorted Arrays", difficulty: "Easy", category: "Arrays", question: "Merging two sorted arrays of size m,n takes?", options: ["O(mn)", "O(m+n)", "O(log(m+n))", "O((m+n)²)"], correctAnswer: 1, explanation: "Two-pointer merge is linear.", hint: "Single pass each." },
  { id: 7, title: "Majority Element", difficulty: "Easy", category: "Arrays", question: "Boyer-Moore voting algorithm uses how much extra space?", options: ["O(n)", "O(log n)", "O(1)", "O(n²)"], correctAnswer: 2, explanation: "Only a candidate and counter.", hint: "Constant variables." },
  { id: 8, title: "Trapping Rain Water", difficulty: "Hard", category: "Arrays", question: "Optimal time complexity?", options: ["O(n²)", "O(n log n)", "O(n)", "O(log n)"], correctAnswer: 2, explanation: "Two-pointer approach is O(n).", hint: "Left-max and right-max." },
  { id: 9, title: "Product Except Self", difficulty: "Medium", category: "Arrays", question: "Without division, optimal time?", options: ["O(n²)", "O(n)", "O(n log n)", "O(1)"], correctAnswer: 1, explanation: "Two passes accumulating prefix/suffix.", hint: "Prefix and suffix products." },
  { id: 10, title: "Container With Most Water", difficulty: "Medium", category: "Arrays", question: "Optimal approach?", options: ["Brute force", "DP", "Two pointers", "BFS"], correctAnswer: 2, explanation: "Move pointer with smaller height inward.", hint: "Start from both ends." },

  // Strings (8)
  { id: 11, title: "Valid Anagram", difficulty: "Easy", category: "Strings", question: "Fastest check using sorting?", options: ["O(n)", "O(n log n)", "O(n²)", "O(1)"], correctAnswer: 1, explanation: "Sorting both strings dominates.", hint: "Sorting cost." },
  { id: 12, title: "Longest Substring Without Repeat", difficulty: "Medium", category: "Strings", question: "Best technique?", options: ["DP", "Sliding window + set", "Recursion", "Trie"], correctAnswer: 1, explanation: "Sliding window maintains unique chars.", hint: "Move two pointers." },
  { id: 13, title: "Palindrome Check", difficulty: "Easy", category: "Strings", question: "Space-optimal check?", options: ["O(n)", "O(1) two pointers", "O(log n)", "O(n²)"], correctAnswer: 1, explanation: "Compare i and n-1-i.", hint: "From both ends." },
  { id: 14, title: "Longest Palindromic Substring", difficulty: "Medium", category: "Strings", question: "Manacher's algorithm runs in?", options: ["O(n²)", "O(n log n)", "O(n)", "O(n³)"], correctAnswer: 2, explanation: "Manacher's is linear time.", hint: "Linear." },
  { id: 15, title: "String Matching KMP", difficulty: "Hard", category: "Strings", question: "KMP time complexity?", options: ["O(nm)", "O(n+m)", "O(n log m)", "O(m²)"], correctAnswer: 1, explanation: "Failure function enables linear search.", hint: "Avoid re-comparing." },
  { id: 16, title: "Group Anagrams", difficulty: "Medium", category: "Strings", question: "Best key for grouping?", options: ["Random hash", "Sorted string", "Length", "First char"], correctAnswer: 1, explanation: "Anagrams share sorted form.", hint: "Canonical form." },
  { id: 17, title: "Reverse Words", difficulty: "Easy", category: "Strings", question: "Reversing a string in place is?", options: ["O(n) time, O(1) space", "O(n²) time", "O(n log n)", "O(1) time"], correctAnswer: 0, explanation: "Swap chars in place.", hint: "Two pointers." },
  { id: 18, title: "Z Algorithm", difficulty: "Hard", category: "Strings", question: "Z-algorithm is used for?", options: ["Sorting", "Pattern matching", "Hashing", "Graph search"], correctAnswer: 1, explanation: "Z-array enables O(n) matching.", hint: "Similar to KMP." },

  // Linked List (8)
  { id: 19, title: "Reverse Linked List", difficulty: "Easy", category: "Linked List", question: "Iterative reversal time?", options: ["O(n)", "O(n²)", "O(log n)", "O(1)"], correctAnswer: 0, explanation: "Single pass.", hint: "Three pointers." },
  { id: 20, title: "Detect Cycle", difficulty: "Medium", category: "Linked List", question: "Floyd's algorithm uses?", options: ["Hash set", "Two pointers (slow/fast)", "Stack", "Recursion"], correctAnswer: 1, explanation: "Tortoise and hare.", hint: "Different speeds." },
  { id: 21, title: "Merge Two Sorted Lists", difficulty: "Easy", category: "Linked List", question: "Time complexity?", options: ["O(n+m)", "O(nm)", "O(n log n)", "O(1)"], correctAnswer: 0, explanation: "Single pass with two pointers.", hint: "Merge step." },
  { id: 22, title: "Middle of Linked List", difficulty: "Easy", category: "Linked List", question: "One-pass approach?", options: ["Length then half", "Slow/fast pointers", "Recursion", "Stack"], correctAnswer: 1, explanation: "Fast moves 2x speed.", hint: "Two pointers." },
  { id: 23, title: "Remove Nth From End", difficulty: "Medium", category: "Linked List", question: "Best technique?", options: ["Two pass length", "Two pointers with gap n", "Stack", "Hash map"], correctAnswer: 1, explanation: "Maintain n-gap pointers.", hint: "Gap of n nodes." },
  { id: 24, title: "Intersection of Lists", difficulty: "Easy", category: "Linked List", question: "O(1) space approach?", options: ["Hashing", "Two pointer switch", "Reverse both", "Sort"], correctAnswer: 1, explanation: "Switch heads when one pointer ends.", hint: "Equal path length." },
  { id: 25, title: "Add Two Numbers", difficulty: "Medium", category: "Linked List", question: "What to track?", options: ["Carry", "Length", "Hash", "Sum total"], correctAnswer: 0, explanation: "Carry propagates each digit.", hint: "Addition basics." },
  { id: 26, title: "Copy List with Random Pointer", difficulty: "Hard", category: "Linked List", question: "Best space complexity?", options: ["O(n) hash", "O(1) interleave", "O(n²)", "O(log n)"], correctAnswer: 1, explanation: "Interleave clones then unweave.", hint: "Weave nodes." },

  // Trees (8)
  { id: 27, title: "Tree Inorder Traversal", difficulty: "Easy", category: "Trees", question: "Inorder of BST yields?", options: ["Random order", "Sorted order", "Reverse sorted", "Level order"], correctAnswer: 1, explanation: "BST property gives sorted output.", hint: "BST property." },
  { id: 28, title: "Height of Tree", difficulty: "Easy", category: "Trees", question: "Recursive height computation is?", options: ["O(n)", "O(log n)", "O(n²)", "O(1)"], correctAnswer: 0, explanation: "Visits every node.", hint: "DFS each node." },
  { id: 29, title: "Balanced Tree Check", difficulty: "Medium", category: "Trees", question: "Optimal time?", options: ["O(n²)", "O(n)", "O(n log n)", "O(log n)"], correctAnswer: 1, explanation: "Bottom-up height returns -1 on imbalance.", hint: "Single traversal." },
  { id: 30, title: "Lowest Common Ancestor", difficulty: "Medium", category: "Trees", question: "Recursive LCA in binary tree?", options: ["O(n)", "O(log n)", "O(n²)", "O(1)"], correctAnswer: 0, explanation: "Visit each node once.", hint: "Recursive DFS." },
  { id: 31, title: "Diameter of Tree", difficulty: "Medium", category: "Trees", question: "Diameter requires?", options: ["Max of (left+right) at each node", "Just height", "BFS only", "Sorting"], correctAnswer: 0, explanation: "Track max path through each node.", hint: "Left height + right height." },
  { id: 32, title: "Serialize Binary Tree", difficulty: "Hard", category: "Trees", question: "Common approach?", options: ["Inorder only", "Preorder with null markers", "Just BFS values", "Heap"], correctAnswer: 1, explanation: "Need nulls to reconstruct shape.", hint: "Mark missing children." },
  { id: 33, title: "BST Validation", difficulty: "Medium", category: "Trees", question: "Best validation method?", options: ["Check children", "Inorder must be sorted", "Random check", "Level order"], correctAnswer: 1, explanation: "BST inorder is strictly increasing.", hint: "Use inorder." },
  { id: 34, title: "Tree Level Order", difficulty: "Medium", category: "Trees", question: "Level-order uses?", options: ["Stack", "Queue (BFS)", "Recursion only", "Hash"], correctAnswer: 1, explanation: "BFS with queue.", hint: "FIFO." },

  // Graphs (8)
  { id: 35, title: "BFS Traversal", difficulty: "Easy", category: "Graphs", question: "BFS data structure?", options: ["Stack", "Queue", "Heap", "Tree"], correctAnswer: 1, explanation: "FIFO queue gives level order.", hint: "Level by level." },
  { id: 36, title: "DFS Traversal", difficulty: "Easy", category: "Graphs", question: "DFS uses?", options: ["Queue", "Stack/Recursion", "Heap", "Trie"], correctAnswer: 1, explanation: "Go deep before backtrack.", hint: "LIFO." },
  { id: 37, title: "Dijkstra", difficulty: "Medium", category: "Graphs", question: "Dijkstra requires?", options: ["Non-negative weights", "Negative weights", "DAG", "Tree"], correctAnswer: 0, explanation: "Greedy fails with negatives.", hint: "No negative edges." },
  { id: 38, title: "Bellman-Ford", difficulty: "Hard", category: "Graphs", question: "Time complexity?", options: ["O(V+E)", "O(VE)", "O(V²)", "O(E log V)"], correctAnswer: 1, explanation: "V-1 relaxations of E edges.", hint: "Edge relaxation." },
  { id: 39, title: "Topological Sort", difficulty: "Medium", category: "Graphs", question: "Applicable for?", options: ["Any graph", "Undirected only", "DAG only", "Weighted only"], correctAnswer: 2, explanation: "Cycles prevent ordering.", hint: "Directed acyclic." },
  { id: 40, title: "Union Find", difficulty: "Medium", category: "Graphs", question: "Optimization techniques?", options: ["Path compression + rank", "Sorting", "Hashing", "BFS"], correctAnswer: 0, explanation: "Near O(1) amortized.", hint: "Two optimizations." },
  { id: 41, title: "MST Kruskal", difficulty: "Hard", category: "Graphs", question: "Uses?", options: ["DFS", "Union-Find", "BFS", "DP"], correctAnswer: 1, explanation: "Detects cycles via DSU.", hint: "DSU." },
  { id: 42, title: "Cycle Detection", difficulty: "Medium", category: "Graphs", question: "In undirected graph use?", options: ["DFS with visited", "BFS only", "Dijkstra", "Sort"], correctAnswer: 0, explanation: "Back edge to visited non-parent.", hint: "DFS works." },

  // DP (8)
  { id: 43, title: "Fibonacci DP", difficulty: "Easy", category: "Dynamic Programming", question: "DP reduces time to?", options: ["O(2^n)", "O(n)", "O(log n)", "O(n²)"], correctAnswer: 1, explanation: "Memoize subproblems.", hint: "Linear with memo." },
  { id: 44, title: "0/1 Knapsack", difficulty: "Medium", category: "Dynamic Programming", question: "Time complexity?", options: ["O(n)", "O(nW)", "O(2^n)", "O(W log n)"], correctAnswer: 1, explanation: "n items × W capacity.", hint: "Two dimensions." },
  { id: 45, title: "LCS", difficulty: "Medium", category: "Dynamic Programming", question: "Longest Common Subseq DP table?", options: ["1D", "2D (m×n)", "3D", "O(1)"], correctAnswer: 1, explanation: "Indices over both strings.", hint: "Two strings." },
  { id: 46, title: "Coin Change", difficulty: "Medium", category: "Dynamic Programming", question: "Min coins time?", options: ["O(n)", "O(amount × coins)", "O(2^n)", "O(log n)"], correctAnswer: 1, explanation: "DP over amount and coins.", hint: "Two loops." },
  { id: 47, title: "Edit Distance", difficulty: "Hard", category: "Dynamic Programming", question: "DP dimensions?", options: ["1D", "2D", "3D", "O(1)"], correctAnswer: 1, explanation: "Indices i,j for both strings.", hint: "Levenshtein." },
  { id: 48, title: "Longest Increasing Subseq", difficulty: "Medium", category: "Dynamic Programming", question: "Optimal time?", options: ["O(n²)", "O(n log n)", "O(n)", "O(2^n)"], correctAnswer: 1, explanation: "Patience sorting / binary search.", hint: "Binary search." },
  { id: 49, title: "Matrix Chain", difficulty: "Hard", category: "Dynamic Programming", question: "Time complexity?", options: ["O(n²)", "O(n³)", "O(2^n)", "O(n log n)"], correctAnswer: 1, explanation: "Three nested loops over i,j,k.", hint: "Cubic." },
  { id: 50, title: "House Robber", difficulty: "Easy", category: "Dynamic Programming", question: "Recurrence?", options: ["dp[i]=dp[i-1]+nums[i]", "dp[i]=max(dp[i-1], dp[i-2]+nums[i])", "dp[i]=min(...)", "dp[i]=nums[i]"], correctAnswer: 1, explanation: "Skip or take.", hint: "Non-adjacent." },
];
