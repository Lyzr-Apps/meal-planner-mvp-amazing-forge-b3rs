'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import {
  Calendar, Clock, Search, Plus, Minus, Check, ChevronDown, ChevronUp, ChevronRight,
  Download, Copy, Settings, List, Star,
  Loader2, AlertCircle, RefreshCw,
  TrendingUp, Bookmark,
  X, Trash2,
  Users, Leaf, ShoppingCart
} from 'lucide-react'

// ============ TYPES ============

interface Ingredient {
  name: string
  quantity: number
  unit: string
}

interface MealSlot {
  title: string
  description: string
  tags: string[]
  prep_time_minutes: number
  ingredients: Ingredient[]
}

interface DayPlan {
  day: string
  breakfast: MealSlot
  lunch: MealSlot
  dinner: MealSlot
}

interface MealPlan {
  week_name: string
  family_size: number
  dietary_preference: string
  budget_tier: string
  days: DayPlan[]
}

interface GroceryItem {
  name: string
  quantity: number
  unit: string
  category: string
  estimated_price: number
}

interface GroceryList {
  items: GroceryItem[]
  total_estimated_cost: number
  currency: string
  budget_tier: string
  family_size: number
}

interface Recipe {
  title: string
  description: string
  tags: string[]
  prep_time_minutes: number
  ingredients: Ingredient[]
}

interface BudgetInsight {
  weekly_estimate: number
  budget_tier: string
  currency: string
  tips: string[]
  savings_suggestions: string[]
}

interface Preferences {
  dietaryPreference: string
  budgetTier: string
  familySize: number
  currency: string
}

interface SavedPlan {
  id: string
  name: string
  created_at: string
  meal_plan: MealPlan
  grocery_list: GroceryList | null
}

// ============ CONSTANTS ============

const AGENT_ID = '699d4085890f638fa36ade21'

const SAMPLE_MEAL_PLAN: MealPlan = {
  week_name: "Week of Feb 24, 2026",
  family_size: 4,
  dietary_preference: "both",
  budget_tier: "medium",
  days: [
    {
      day: "Monday",
      breakfast: { title: "Poha with Peanuts", description: "Flattened rice tempered with mustard seeds, turmeric, curry leaves, and topped with roasted peanuts and fresh coriander.", tags: ["veg", "quick", "budget"], prep_time_minutes: 15, ingredients: [{ name: "Flattened Rice (Poha)", quantity: 300, unit: "g" }, { name: "Peanuts", quantity: 50, unit: "g" }, { name: "Onion", quantity: 1, unit: "pc" }, { name: "Green Chili", quantity: 2, unit: "pc" }] },
      lunch: { title: "Rajma Chawal", description: "Creamy kidney bean curry served over steamed basmati rice, garnished with fresh onion rings and lemon.", tags: ["veg", "kid-friendly"], prep_time_minutes: 45, ingredients: [{ name: "Kidney Beans", quantity: 250, unit: "g" }, { name: "Basmati Rice", quantity: 400, unit: "g" }, { name: "Tomato", quantity: 3, unit: "pc" }, { name: "Onion", quantity: 2, unit: "pc" }] },
      dinner: { title: "Chicken Tikka with Roti", description: "Marinated chicken pieces grilled to perfection, served with whole wheat roti and mint chutney.", tags: ["non-veg"], prep_time_minutes: 40, ingredients: [{ name: "Chicken Breast", quantity: 500, unit: "g" }, { name: "Yogurt", quantity: 100, unit: "g" }, { name: "Whole Wheat Flour", quantity: 200, unit: "g" }] }
    },
    {
      day: "Tuesday",
      breakfast: { title: "Masala Dosa", description: "Crispy rice and lentil crepe filled with spiced potato filling, served with coconut chutney and sambar.", tags: ["veg"], prep_time_minutes: 30, ingredients: [{ name: "Dosa Batter", quantity: 500, unit: "ml" }, { name: "Potato", quantity: 3, unit: "pc" }, { name: "Coconut", quantity: 50, unit: "g" }] },
      lunch: { title: "Chole Bhature", description: "Spicy chickpea curry with deep-fried puffed bread, a classic North Indian combination.", tags: ["veg", "kid-friendly"], prep_time_minutes: 50, ingredients: [{ name: "Chickpeas", quantity: 250, unit: "g" }, { name: "All Purpose Flour", quantity: 300, unit: "g" }, { name: "Tomato", quantity: 3, unit: "pc" }] },
      dinner: { title: "Fish Curry with Rice", description: "Light coconut-based fish curry with aromatic spices, served with steamed rice.", tags: ["non-veg", "budget"], prep_time_minutes: 35, ingredients: [{ name: "Fish Fillets", quantity: 400, unit: "g" }, { name: "Coconut Milk", quantity: 200, unit: "ml" }, { name: "Rice", quantity: 400, unit: "g" }] }
    },
    {
      day: "Wednesday",
      breakfast: { title: "Upma", description: "Savory semolina porridge with vegetables, tempered with mustard seeds and curry leaves.", tags: ["veg", "quick", "budget"], prep_time_minutes: 20, ingredients: [{ name: "Semolina", quantity: 200, unit: "g" }, { name: "Mixed Vegetables", quantity: 100, unit: "g" }, { name: "Cashews", quantity: 20, unit: "g" }] },
      lunch: { title: "Paneer Butter Masala with Naan", description: "Rich and creamy paneer curry with freshly baked naan bread.", tags: ["veg", "kid-friendly"], prep_time_minutes: 40, ingredients: [{ name: "Paneer", quantity: 300, unit: "g" }, { name: "Butter", quantity: 50, unit: "g" }, { name: "Cream", quantity: 100, unit: "ml" }] },
      dinner: { title: "Egg Fried Rice", description: "Quick stir-fried rice with scrambled eggs, vegetables, and soy sauce.", tags: ["non-veg", "quick"], prep_time_minutes: 20, ingredients: [{ name: "Rice", quantity: 400, unit: "g" }, { name: "Eggs", quantity: 4, unit: "pc" }, { name: "Soy Sauce", quantity: 30, unit: "ml" }] }
    },
    {
      day: "Thursday",
      breakfast: { title: "Aloo Paratha", description: "Stuffed whole wheat flatbread with spiced potato filling, served with yogurt and pickle.", tags: ["veg", "kid-friendly"], prep_time_minutes: 30, ingredients: [{ name: "Whole Wheat Flour", quantity: 200, unit: "g" }, { name: "Potato", quantity: 3, unit: "pc" }, { name: "Yogurt", quantity: 100, unit: "g" }] },
      lunch: { title: "Dal Fry with Jeera Rice", description: "Tempered yellow lentils with cumin-flavored rice, a comforting staple.", tags: ["veg", "budget"], prep_time_minutes: 35, ingredients: [{ name: "Toor Dal", quantity: 200, unit: "g" }, { name: "Basmati Rice", quantity: 400, unit: "g" }, { name: "Cumin Seeds", quantity: 10, unit: "g" }] },
      dinner: { title: "Mutton Keema with Pav", description: "Minced mutton cooked with peas and aromatic spices, served with soft bread rolls.", tags: ["non-veg"], prep_time_minutes: 50, ingredients: [{ name: "Minced Mutton", quantity: 500, unit: "g" }, { name: "Green Peas", quantity: 100, unit: "g" }, { name: "Pav Bread", quantity: 8, unit: "pc" }] }
    },
    {
      day: "Friday",
      breakfast: { title: "Idli Sambar", description: "Steamed rice cakes served with tangy lentil soup and coconut chutney.", tags: ["veg", "budget"], prep_time_minutes: 25, ingredients: [{ name: "Idli Batter", quantity: 500, unit: "ml" }, { name: "Mixed Vegetables", quantity: 150, unit: "g" }, { name: "Tamarind", quantity: 20, unit: "g" }] },
      lunch: { title: "Biryani", description: "Fragrant layered rice with vegetables and aromatic spices, served with raita.", tags: ["veg"], prep_time_minutes: 60, ingredients: [{ name: "Basmati Rice", quantity: 500, unit: "g" }, { name: "Mixed Vegetables", quantity: 300, unit: "g" }, { name: "Biryani Masala", quantity: 30, unit: "g" }] },
      dinner: { title: "Butter Chicken with Naan", description: "Tender chicken in rich tomato-butter gravy, served with freshly made naan.", tags: ["non-veg", "kid-friendly"], prep_time_minutes: 45, ingredients: [{ name: "Chicken", quantity: 500, unit: "g" }, { name: "Butter", quantity: 60, unit: "g" }, { name: "Cream", quantity: 100, unit: "ml" }] }
    },
    {
      day: "Saturday",
      breakfast: { title: "Bread Omelette", description: "Fluffy omelette with vegetables stuffed between toasted bread slices.", tags: ["non-veg", "quick"], prep_time_minutes: 10, ingredients: [{ name: "Eggs", quantity: 4, unit: "pc" }, { name: "Bread", quantity: 4, unit: "slices" }, { name: "Onion", quantity: 1, unit: "pc" }] },
      lunch: { title: "Pav Bhaji", description: "Spiced mixed vegetable mash served with buttered bread rolls, a Mumbai street food classic.", tags: ["veg", "kid-friendly", "budget"], prep_time_minutes: 35, ingredients: [{ name: "Mixed Vegetables", quantity: 500, unit: "g" }, { name: "Pav Bread", quantity: 8, unit: "pc" }, { name: "Butter", quantity: 50, unit: "g" }] },
      dinner: { title: "Prawn Masala with Rice", description: "Spicy coastal-style prawn curry served with steamed rice.", tags: ["non-veg"], prep_time_minutes: 30, ingredients: [{ name: "Prawns", quantity: 400, unit: "g" }, { name: "Coconut Milk", quantity: 200, unit: "ml" }, { name: "Rice", quantity: 400, unit: "g" }] }
    },
    {
      day: "Sunday",
      breakfast: { title: "Pancakes with Honey", description: "Fluffy homemade pancakes drizzled with honey and fresh fruits.", tags: ["veg", "kid-friendly", "quick"], prep_time_minutes: 20, ingredients: [{ name: "Flour", quantity: 200, unit: "g" }, { name: "Milk", quantity: 200, unit: "ml" }, { name: "Honey", quantity: 50, unit: "ml" }] },
      lunch: { title: "Chicken Biryani", description: "Aromatic layered rice with tender chicken pieces, saffron, and whole spices.", tags: ["non-veg", "kid-friendly"], prep_time_minutes: 60, ingredients: [{ name: "Chicken", quantity: 500, unit: "g" }, { name: "Basmati Rice", quantity: 500, unit: "g" }, { name: "Saffron", quantity: 1, unit: "g" }] },
      dinner: { title: "Palak Paneer with Roti", description: "Creamy spinach and cottage cheese curry with whole wheat flatbread.", tags: ["veg"], prep_time_minutes: 35, ingredients: [{ name: "Spinach", quantity: 300, unit: "g" }, { name: "Paneer", quantity: 250, unit: "g" }, { name: "Whole Wheat Flour", quantity: 200, unit: "g" }] }
    }
  ]
}

const SAMPLE_GROCERY_LIST: GroceryList = {
  items: [
    { name: "Basmati Rice", quantity: 2, unit: "kg", category: "Grains & Pulses", estimated_price: 180 },
    { name: "Whole Wheat Flour", quantity: 1, unit: "kg", category: "Grains & Pulses", estimated_price: 55 },
    { name: "Toor Dal", quantity: 500, unit: "g", category: "Grains & Pulses", estimated_price: 90 },
    { name: "Kidney Beans", quantity: 250, unit: "g", category: "Grains & Pulses", estimated_price: 60 },
    { name: "Chickpeas", quantity: 250, unit: "g", category: "Grains & Pulses", estimated_price: 55 },
    { name: "Onion", quantity: 2, unit: "kg", category: "Vegetables", estimated_price: 60 },
    { name: "Tomato", quantity: 1.5, unit: "kg", category: "Vegetables", estimated_price: 50 },
    { name: "Potato", quantity: 1.5, unit: "kg", category: "Vegetables", estimated_price: 40 },
    { name: "Spinach", quantity: 300, unit: "g", category: "Vegetables", estimated_price: 30 },
    { name: "Mixed Vegetables", quantity: 1, unit: "kg", category: "Vegetables", estimated_price: 80 },
    { name: "Green Peas", quantity: 200, unit: "g", category: "Vegetables", estimated_price: 40 },
    { name: "Chicken", quantity: 1.5, unit: "kg", category: "Proteins", estimated_price: 450 },
    { name: "Eggs", quantity: 12, unit: "pc", category: "Proteins", estimated_price: 84 },
    { name: "Paneer", quantity: 550, unit: "g", category: "Proteins", estimated_price: 220 },
    { name: "Prawns", quantity: 400, unit: "g", category: "Proteins", estimated_price: 360 },
    { name: "Fish Fillets", quantity: 400, unit: "g", category: "Proteins", estimated_price: 280 },
    { name: "Minced Mutton", quantity: 500, unit: "g", category: "Proteins", estimated_price: 400 },
    { name: "Yogurt", quantity: 500, unit: "g", category: "Dairy", estimated_price: 50 },
    { name: "Butter", quantity: 200, unit: "g", category: "Dairy", estimated_price: 100 },
    { name: "Cream", quantity: 200, unit: "ml", category: "Dairy", estimated_price: 60 },
    { name: "Milk", quantity: 500, unit: "ml", category: "Dairy", estimated_price: 30 },
    { name: "Coconut Milk", quantity: 400, unit: "ml", category: "Dairy", estimated_price: 120 },
    { name: "Cooking Oil", quantity: 1, unit: "ltr", category: "Oils & Spices", estimated_price: 160 },
    { name: "Biryani Masala", quantity: 50, unit: "g", category: "Oils & Spices", estimated_price: 45 },
    { name: "Cumin Seeds", quantity: 50, unit: "g", category: "Oils & Spices", estimated_price: 30 },
    { name: "Saffron", quantity: 1, unit: "g", category: "Oils & Spices", estimated_price: 80 },
    { name: "Soy Sauce", quantity: 50, unit: "ml", category: "Oils & Spices", estimated_price: 40 }
  ],
  total_estimated_cost: 3299,
  currency: "INR",
  budget_tier: "medium",
  family_size: 4
}

const SAMPLE_RECIPES: Recipe[] = [
  { title: "Quick Vegetable Stir Fry", description: "A colorful and nutritious stir fry with seasonal vegetables, garlic, and soy sauce. Perfect for busy weeknights.", tags: ["veg", "quick", "budget"], prep_time_minutes: 15, ingredients: [{ name: "Mixed Vegetables", quantity: 400, unit: "g" }, { name: "Garlic", quantity: 4, unit: "cloves" }, { name: "Soy Sauce", quantity: 30, unit: "ml" }] },
  { title: "Egg Bhurji", description: "Indian-style scrambled eggs with onions, tomatoes, green chilies, and fresh coriander. A protein-packed quick meal.", tags: ["non-veg", "quick", "budget"], prep_time_minutes: 10, ingredients: [{ name: "Eggs", quantity: 4, unit: "pc" }, { name: "Onion", quantity: 1, unit: "pc" }, { name: "Tomato", quantity: 1, unit: "pc" }] },
  { title: "Khichdi", description: "Comforting one-pot meal of rice and lentils cooked with mild spices. Great for kids and easy on the stomach.", tags: ["veg", "kid-friendly", "budget", "quick"], prep_time_minutes: 25, ingredients: [{ name: "Rice", quantity: 200, unit: "g" }, { name: "Moong Dal", quantity: 100, unit: "g" }, { name: "Ghee", quantity: 20, unit: "g" }] },
  { title: "Pasta Arabiata", description: "Italian-style pasta in spicy tomato sauce with garlic and basil. A global favorite adapted for Indian kitchens.", tags: ["veg", "kid-friendly"], prep_time_minutes: 25, ingredients: [{ name: "Pasta", quantity: 300, unit: "g" }, { name: "Tomato Puree", quantity: 200, unit: "ml" }, { name: "Garlic", quantity: 4, unit: "cloves" }] }
]

const SAMPLE_BUDGET_INSIGHT: BudgetInsight = {
  weekly_estimate: 3299,
  budget_tier: "medium",
  currency: "INR",
  tips: [
    "Buy seasonal vegetables in bulk from local mandis for 20-30% savings",
    "Prepare staples like dal and rice in larger batches to save gas and time",
    "Use whole spices instead of packaged masala mixes for better flavor and cost savings",
    "Replace expensive proteins with eggs or paneer on some days"
  ],
  savings_suggestions: [
    "Switch to frozen prawns instead of fresh to save around 100 INR",
    "Use mustard oil instead of olive oil for Indian cooking to save 60 INR",
    "Buy chicken in bulk (2kg+) for a per-kg discount of 30-40 INR",
    "Make yogurt at home instead of buying packaged to save 25 INR weekly"
  ]
}

// ============ HELPERS ============

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function getTagColor(tag: string): string {
  const t = tag.toLowerCase()
  if (t === 'veg' || t === 'vegetarian') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  if (t === 'non-veg' || t === 'non-vegetarian') return 'bg-red-100 text-red-700 border-red-200'
  if (t === 'quick') return 'bg-amber-100 text-amber-700 border-amber-200'
  if (t === 'budget') return 'bg-blue-100 text-blue-700 border-blue-200'
  if (t === 'kid-friendly') return 'bg-purple-100 text-purple-700 border-purple-200'
  return 'bg-stone-100 text-stone-600 border-stone-200'
}

function getMealSlotIcon(slot: string): string {
  if (slot === 'breakfast') return '🌅'
  if (slot === 'lunch') return '☀️'
  if (slot === 'dinner') return '🌙'
  return ''
}

function groupByCategory(items: GroceryItem[]): Record<string, GroceryItem[]> {
  const groups: Record<string, GroceryItem[]> = {}
  for (const item of items) {
    const cat = item.category || 'Other'
    if (!groups[cat]) groups[cat] = []
    groups[cat].push(item)
  }
  return groups
}

// ============ ERROR BOUNDARY ============

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-stone-50">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2 text-stone-800">Something went wrong</h2>
            <p className="text-stone-500 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-emerald-600 text-white rounded-md text-sm hover:bg-emerald-700 transition-colors">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============ SUB-COMPONENTS ============

function MealSlotCard({ meal, slotName, isExpanded, onToggle }: { meal: MealSlot | undefined; slotName: string; isExpanded: boolean; onToggle: () => void }) {
  if (!meal) return null
  const tags = Array.isArray(meal?.tags) ? meal.tags : []
  const ingredients = Array.isArray(meal?.ingredients) ? meal.ingredients : []

  return (
    <div className="border border-stone-200 rounded-lg overflow-hidden bg-white hover:shadow-md transition-shadow">
      <button onClick={onToggle} className="w-full text-left p-3 flex items-start gap-3">
        <span className="text-lg mt-0.5 shrink-0">{getMealSlotIcon(slotName)}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium uppercase tracking-wider text-stone-400">{slotName}</span>
            <div className="flex items-center gap-1 text-xs text-stone-400">
              <Clock className="h-3 w-3" />
              <span>{meal?.prep_time_minutes ?? '?'} min</span>
            </div>
          </div>
          <p className="font-medium text-stone-800 text-sm leading-tight">{meal?.title ?? 'Untitled'}</p>
          <div className="flex flex-wrap gap-1 mt-1.5">
            {tags.map((tag, i) => (
              <span key={i} className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${getTagColor(tag)}`}>{tag}</span>
            ))}
          </div>
        </div>
        <div className="shrink-0 mt-1">
          {isExpanded ? <ChevronUp className="h-4 w-4 text-stone-400" /> : <ChevronDown className="h-4 w-4 text-stone-400" />}
        </div>
      </button>
      {isExpanded && (
        <div className="px-3 pb-3 border-t border-stone-100">
          <p className="text-sm text-stone-600 mt-2 mb-3">{meal?.description ?? ''}</p>
          {ingredients.length > 0 && (
            <div>
              <p className="text-xs font-medium text-stone-500 uppercase tracking-wider mb-1.5">Ingredients</p>
              <div className="grid grid-cols-2 gap-1">
                {ingredients.map((ing, i) => (
                  <span key={i} className="text-xs text-stone-600 bg-stone-50 rounded px-2 py-1">{ing?.quantity ?? ''} {ing?.unit ?? ''} {ing?.name ?? ''}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function DayCard({ dayPlan, expandedMeal, onToggleMeal }: { dayPlan: DayPlan; expandedMeal: string | null; onToggleMeal: (key: string) => void }) {
  const day = dayPlan?.day ?? 'Day'
  const dayKey = day.toLowerCase()

  return (
    <Card className="border-stone-200 shadow-sm">
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-emerald-600" />
          <CardTitle className="text-base font-bold text-stone-800">{day}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-2">
        <MealSlotCard meal={dayPlan?.breakfast} slotName="breakfast" isExpanded={expandedMeal === `${dayKey}-breakfast`} onToggle={() => onToggleMeal(`${dayKey}-breakfast`)} />
        <MealSlotCard meal={dayPlan?.lunch} slotName="lunch" isExpanded={expandedMeal === `${dayKey}-lunch`} onToggle={() => onToggleMeal(`${dayKey}-lunch`)} />
        <MealSlotCard meal={dayPlan?.dinner} slotName="dinner" isExpanded={expandedMeal === `${dayKey}-dinner`} onToggle={() => onToggleMeal(`${dayKey}-dinner`)} />
      </CardContent>
    </Card>
  )
}

function RecipeCard({ recipe, isExpanded, onToggle }: { recipe: Recipe; isExpanded: boolean; onToggle: () => void }) {
  const tags = Array.isArray(recipe?.tags) ? recipe.tags : []
  const ingredients = Array.isArray(recipe?.ingredients) ? recipe.ingredients : []

  return (
    <Card className="border-stone-200 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <button onClick={onToggle} className="w-full text-left">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-stone-800 text-sm">{recipe?.title ?? 'Untitled'}</h3>
              <p className="text-xs text-stone-500 mt-1 line-clamp-2">{recipe?.description ?? ''}</p>
            </div>
            <div className="shrink-0 flex flex-col items-end gap-1">
              <div className="flex items-center gap-1 text-xs text-stone-400">
                <Clock className="h-3 w-3" />
                <span>{recipe?.prep_time_minutes ?? '?'}m</span>
              </div>
              {isExpanded ? <ChevronUp className="h-4 w-4 text-stone-400" /> : <ChevronDown className="h-4 w-4 text-stone-400" />}
            </div>
          </div>
          <div className="flex flex-wrap gap-1 mt-2">
            {tags.map((tag, i) => (
              <span key={i} className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${getTagColor(tag)}`}>{tag}</span>
            ))}
          </div>
        </button>
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-stone-100">
            <p className="text-sm text-stone-600 mb-3">{recipe?.description ?? ''}</p>
            {ingredients.length > 0 && (
              <div>
                <p className="text-xs font-medium text-stone-500 uppercase tracking-wider mb-1.5">Ingredients</p>
                <div className="grid grid-cols-2 gap-1">
                  {ingredients.map((ing, i) => (
                    <span key={i} className="text-xs text-stone-600 bg-stone-50 rounded px-2 py-1">{ing?.quantity ?? ''} {ing?.unit ?? ''} {ing?.name ?? ''}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function GroceryCategorySection({ category, items, boughtItems, onToggleBought, defaultOpen }: { category: string; items: GroceryItem[]; boughtItems: Set<string>; onToggleBought: (name: string) => void; defaultOpen: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const catTotal = items.reduce((sum, item) => sum + (item?.estimated_price ?? 0), 0)

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger className="w-full">
        <div className="flex items-center justify-between py-2 px-3 bg-stone-50 rounded-lg hover:bg-stone-100 transition-colors">
          <div className="flex items-center gap-2">
            {isOpen ? <ChevronDown className="h-4 w-4 text-stone-400" /> : <ChevronRight className="h-4 w-4 text-stone-400" />}
            <span className="font-medium text-sm text-stone-700">{category}</span>
            <Badge variant="secondary" className="text-[10px] bg-stone-200 text-stone-600">{items.length}</Badge>
          </div>
          <span className="text-xs text-stone-500 font-medium">Rs. {catTotal.toLocaleString()}</span>
        </div>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="pl-4 pr-2 py-1 space-y-1">
          {items.map((item, i) => {
            const itemKey = `${item?.name ?? ''}-${item?.category ?? ''}`
            const isBought = boughtItems.has(itemKey)
            return (
              <div key={i} className={`flex items-center gap-3 py-1.5 px-2 rounded-md hover:bg-stone-50 transition-colors ${isBought ? 'opacity-50' : ''}`}>
                <Checkbox checked={isBought} onCheckedChange={() => onToggleBought(itemKey)} className="border-stone-300 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600" />
                <div className="flex-1 min-w-0">
                  <span className={`text-sm text-stone-700 ${isBought ? 'line-through' : ''}`}>{item?.name ?? 'Item'}</span>
                </div>
                <span className="text-xs text-stone-500 shrink-0">{item?.quantity ?? ''} {item?.unit ?? ''}</span>
                <span className="text-xs font-medium text-stone-600 shrink-0 w-16 text-right">Rs. {item?.estimated_price ?? 0}</span>
              </div>
            )
          })}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function BudgetInsightCard({ insight }: { insight: BudgetInsight }) {
  const tips = Array.isArray(insight?.tips) ? insight.tips : []
  const savings = Array.isArray(insight?.savings_suggestions) ? insight.savings_suggestions : []

  return (
    <Card className="border-amber-200 bg-amber-50/50 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-amber-600" />
          <CardTitle className="text-base text-amber-900">Budget Insights</CardTitle>
        </div>
        <CardDescription className="text-amber-700">
          Weekly Estimate: <span className="font-bold text-lg text-amber-900">Rs. {(insight?.weekly_estimate ?? 0).toLocaleString()}</span>
          <span className="ml-2 text-xs">({insight?.budget_tier ?? ''} tier)</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {tips.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-1.5">
              <Leaf className="h-3.5 w-3.5" /> Tips
            </h4>
            <ul className="space-y-1.5">
              {tips.map((tip, i) => (
                <li key={i} className="text-sm text-amber-800 flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 text-emerald-600 shrink-0" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {savings.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-amber-800 mb-2 flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5" /> Savings Suggestions
            </h4>
            <ul className="space-y-1.5">
              {savings.map((sug, i) => (
                <li key={i} className="text-sm text-amber-800 flex items-start gap-2">
                  <TrendingUp className="h-3.5 w-3.5 mt-0.5 text-amber-600 shrink-0" />
                  <span>{sug}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function OnboardingSection({ preferences, setPreferences, onGenerate, loading }: { preferences: Preferences; setPreferences: React.Dispatch<React.SetStateAction<Preferences>>; onGenerate: () => void; loading: boolean }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8">
      <div className="max-w-md w-full space-y-8">
        {/* Hero */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-2xl mb-2">
            <Leaf className="h-8 w-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-stone-800">Plan your week.</h1>
          <p className="text-lg text-emerald-600 font-semibold">Buy less. Waste less.</p>
          <p className="text-sm text-stone-500">Simple weekly meal planning for busy families</p>
        </div>

        {/* Steps */}
        <div className="flex items-center justify-center gap-2 text-xs text-stone-500">
          <div className="flex items-center gap-1.5 bg-stone-100 rounded-full px-3 py-1.5">
            <Settings className="h-3 w-3" />
            <span>Set preferences</span>
          </div>
          <ChevronRight className="h-3 w-3 text-stone-300" />
          <div className="flex items-center gap-1.5 bg-stone-100 rounded-full px-3 py-1.5">
            <Calendar className="h-3 w-3" />
            <span>Generate plan</span>
          </div>
          <ChevronRight className="h-3 w-3 text-stone-300" />
          <div className="flex items-center gap-1.5 bg-stone-100 rounded-full px-3 py-1.5">
            <ShoppingCart className="h-3 w-3" />
            <span>Get list</span>
          </div>
        </div>

        {/* Preferences Form */}
        <Card className="border-stone-200 shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-stone-800">Your Preferences</CardTitle>
            <CardDescription className="text-xs">Customize your meal plan</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Dietary Preference */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-stone-700">Dietary Preference</Label>
              <RadioGroup value={preferences.dietaryPreference} onValueChange={(val) => setPreferences(prev => ({ ...prev, dietaryPreference: val }))} className="flex gap-3">
                <div className="flex items-center gap-1.5">
                  <RadioGroupItem value="vegetarian" id="veg" className="border-emerald-500 text-emerald-600" />
                  <Label htmlFor="veg" className="text-sm cursor-pointer">Vegetarian</Label>
                </div>
                <div className="flex items-center gap-1.5">
                  <RadioGroupItem value="non-vegetarian" id="nonveg" className="border-red-500 text-red-600" />
                  <Label htmlFor="nonveg" className="text-sm cursor-pointer">Non-Veg</Label>
                </div>
                <div className="flex items-center gap-1.5">
                  <RadioGroupItem value="both" id="both" className="border-amber-500 text-amber-600" />
                  <Label htmlFor="both" className="text-sm cursor-pointer">Both</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Budget Tier */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-stone-700">Budget Tier</Label>
              <Select value={preferences.budgetTier} onValueChange={(val) => setPreferences(prev => ({ ...prev, budgetTier: val }))}>
                <SelectTrigger className="border-stone-200">
                  <SelectValue placeholder="Select budget" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low Budget</SelectItem>
                  <SelectItem value="medium">Medium Budget</SelectItem>
                  <SelectItem value="high">High Budget</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Family Size */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-stone-700">Family Size</Label>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="icon" className="h-8 w-8 border-stone-200" onClick={() => setPreferences(prev => ({ ...prev, familySize: Math.max(1, prev.familySize - 1) }))}>
                  <Minus className="h-3 w-3" />
                </Button>
                <div className="flex items-center gap-1.5 bg-stone-50 px-4 py-1.5 rounded-lg min-w-[60px] justify-center">
                  <Users className="h-4 w-4 text-stone-500" />
                  <span className="font-bold text-lg text-stone-800">{preferences.familySize}</span>
                </div>
                <Button variant="outline" size="icon" className="h-8 w-8 border-stone-200" onClick={() => setPreferences(prev => ({ ...prev, familySize: Math.min(8, prev.familySize + 1) }))}>
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={onGenerate} disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-6 text-base rounded-xl shadow-lg shadow-emerald-200">
              {loading ? (
                <span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> Generating your meal plan...</span>
              ) : (
                <span className="flex items-center gap-2"><Calendar className="h-5 w-5" /> Generate My First Plan</span>
              )}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

function AgentStatusSection({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  return (
    <Card className="border-stone-200 bg-stone-50/50">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${loading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
            <span className="text-xs text-stone-500">Meal Planner AI</span>
          </div>
          <span className="text-[10px] text-stone-400 font-mono">{activeAgentId ? 'Processing...' : 'Ready'}</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ============ MAIN PAGE ============

export default function Page() {
  // Core state
  const [activeTab, setActiveTab] = useState<string>('planner')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Sample data toggle
  const [showSampleData, setShowSampleData] = useState(false)

  // Preferences
  const [preferences, setPreferences] = useState<Preferences>({
    dietaryPreference: 'both',
    budgetTier: 'medium',
    familySize: 4,
    currency: 'INR'
  })

  // Data from agent
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null)
  const [groceryList, setGroceryList] = useState<GroceryList | null>(null)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [budgetInsight, setBudgetInsight] = useState<BudgetInsight | null>(null)
  const [agentMessage, setAgentMessage] = useState<string | null>(null)

  // UI state
  const [showOnboarding, setShowOnboarding] = useState(true)
  const [expandedMeal, setExpandedMeal] = useState<string | null>(null)
  const [expandedRecipe, setExpandedRecipe] = useState<string | null>(null)
  const [recipeSearchQuery, setRecipeSearchQuery] = useState('')
  const [selectedFilters, setSelectedFilters] = useState<string[]>([])
  const [boughtItems, setBoughtItems] = useState<Set<string>>(new Set())
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>([])
  const [copiedStatus, setCopiedStatus] = useState(false)

  // Effective data (real or sample)
  const effectivePlan = showSampleData && !mealPlan ? SAMPLE_MEAL_PLAN : mealPlan
  const effectiveGrocery = showSampleData && !groceryList ? SAMPLE_GROCERY_LIST : groceryList
  const effectiveRecipes = showSampleData && recipes.length === 0 ? SAMPLE_RECIPES : recipes
  const effectiveBudget = showSampleData && !budgetInsight ? SAMPLE_BUDGET_INSIGHT : budgetInsight

  // LocalStorage persistence
  useEffect(() => {
    try {
      const saved = localStorage.getItem('mealplanner_preferences')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed && typeof parsed === 'object') setPreferences(parsed)
      }
    } catch {}
    try {
      const plans = localStorage.getItem('mealplanner_saved_plans')
      if (plans) {
        const parsed = JSON.parse(plans)
        if (Array.isArray(parsed)) setSavedPlans(parsed)
      }
    } catch {}
    try {
      const currentPlan = localStorage.getItem('mealplanner_current_plan')
      if (currentPlan) {
        const parsed = JSON.parse(currentPlan)
        if (parsed?.meal_plan) { setMealPlan(parsed.meal_plan); setShowOnboarding(false) }
        if (parsed?.grocery_list) setGroceryList(parsed.grocery_list)
        if (parsed?.budget_insight) setBudgetInsight(parsed.budget_insight)
        if (Array.isArray(parsed?.recipes)) setRecipes(parsed.recipes)
      }
    } catch {}
    try {
      const bought = localStorage.getItem('mealplanner_bought_items')
      if (bought) {
        const parsed = JSON.parse(bought)
        if (Array.isArray(parsed)) setBoughtItems(new Set(parsed))
      }
    } catch {}
  }, [])

  useEffect(() => {
    localStorage.setItem('mealplanner_preferences', JSON.stringify(preferences))
  }, [preferences])

  useEffect(() => {
    if (mealPlan) {
      localStorage.setItem('mealplanner_current_plan', JSON.stringify({
        meal_plan: mealPlan,
        grocery_list: groceryList,
        budget_insight: budgetInsight,
        recipes
      }))
    }
  }, [mealPlan, groceryList, budgetInsight, recipes])

  useEffect(() => {
    localStorage.setItem('mealplanner_bought_items', JSON.stringify(Array.from(boughtItems)))
  }, [boughtItems])

  // Agent call: Generate plan
  const generatePlan = useCallback(async () => {
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    const message = `Generate a 7-day weekly meal plan for a family of ${preferences.familySize}. Dietary preference: ${preferences.dietaryPreference}. Budget tier: ${preferences.budgetTier}. Include breakfast, lunch, and dinner for each day (Monday to Sunday). Focus on Indian home-cooked meals with some global variety.`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success && result.response?.status === 'success') {
        const data = result.response.result
        if (data?.meal_plan) setMealPlan(data.meal_plan)
        if (data?.grocery_list) setGroceryList(data.grocery_list)
        if (data?.budget_insight) setBudgetInsight(data.budget_insight)
        if (Array.isArray(data?.recipes)) setRecipes(data.recipes)
        if (data?.message) setAgentMessage(data.message)
        setShowOnboarding(false)
        setBoughtItems(new Set())
      } else {
        setError(result.response?.message || result.error || 'Failed to generate plan. Please try again.')
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [preferences])

  // Agent call: Generate grocery list
  const generateGroceryList = useCallback(async () => {
    const plan = effectivePlan
    if (!plan) return
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    const days = Array.isArray(plan?.days) ? plan.days : []
    const mealTitles = days.map(d => `${d?.day ?? ''}: ${d?.breakfast?.title ?? ''}, ${d?.lunch?.title ?? ''}, ${d?.dinner?.title ?? ''}`).join('; ')
    const message = `Generate a consolidated, deduplicated grocery list for this weekly meal plan for a family of ${preferences.familySize}: ${mealTitles}. Group by category, sum quantities for duplicate ingredients, and provide estimated prices in INR. Budget tier: ${preferences.budgetTier}.`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success && result.response?.status === 'success') {
        const data = result.response.result
        if (data?.grocery_list) {
          setGroceryList(data.grocery_list)
          setActiveTab('grocery')
          setBoughtItems(new Set())
        }
        if (data?.message) setAgentMessage(data.message)
      } else {
        setError(result.response?.message || result.error || 'Failed to generate grocery list.')
      }
    } catch {
      setError('Network error. Please try again.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [effectivePlan, preferences])

  // Agent call: Search recipes
  const searchRecipes = useCallback(async () => {
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    const filters = selectedFilters.length > 0 ? `Filters: ${selectedFilters.join(', ')}.` : ''
    const message = `Suggest 8-10 recipes${recipeSearchQuery ? ` matching "${recipeSearchQuery}"` : ''}. ${filters} Family size: ${preferences.familySize}. Dietary preference: ${preferences.dietaryPreference}. Include Indian and global options.`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success && result.response?.status === 'success') {
        const data = result.response.result
        if (Array.isArray(data?.recipes)) setRecipes(data.recipes)
        if (data?.message) setAgentMessage(data.message)
      } else {
        setError(result.response?.message || result.error || 'Failed to search recipes.')
      }
    } catch {
      setError('Network error. Please try again.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [recipeSearchQuery, selectedFilters, preferences])

  // Agent call: Budget insights
  const getBudgetInsights = useCallback(async () => {
    if (!effectivePlan) return
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    const message = `Provide budget insights for my weekly meal plan. Family size: ${preferences.familySize}. Budget tier: ${preferences.budgetTier}. Give tips to save money and suggest ingredient substitutions.`

    try {
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success && result.response?.status === 'success') {
        const data = result.response.result
        if (data?.budget_insight) setBudgetInsight(data.budget_insight)
        if (data?.message) setAgentMessage(data.message)
      } else {
        setError(result.response?.message || result.error || 'Failed to get budget insights.')
      }
    } catch {
      setError('Network error. Please try again.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }, [effectivePlan, preferences])

  // Toggle bought item
  const toggleBought = useCallback((key: string) => {
    setBoughtItems(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  // Copy grocery list
  const copyGroceryList = useCallback(async () => {
    const gl = effectiveGrocery
    if (!gl || !Array.isArray(gl?.items)) return
    const text = gl.items.map(item => `${item?.name ?? ''}: ${item?.quantity ?? ''} ${item?.unit ?? ''} - Rs. ${item?.estimated_price ?? 0}`).join('\n') + `\n\nTotal: Rs. ${gl?.total_estimated_cost ?? 0}`
    const success = await copyToClipboard(text)
    if (success) {
      setCopiedStatus(true)
      setTimeout(() => setCopiedStatus(false), 2000)
    }
  }, [effectiveGrocery])

  // Export CSV
  const exportCSV = useCallback(() => {
    const gl = effectiveGrocery
    if (!gl || !Array.isArray(gl?.items)) return
    const headers = 'Ingredient,Quantity,Unit,Category,Estimated Price (INR)\n'
    const rows = gl.items.map(item => `"${item?.name ?? ''}",${item?.quantity ?? 0},"${item?.unit ?? ''}","${item?.category ?? ''}",${item?.estimated_price ?? 0}`).join('\n')
    const csv = headers + rows
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `grocery-list-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setStatusMessage('CSV downloaded successfully')
    setTimeout(() => setStatusMessage(null), 3000)
  }, [effectiveGrocery])

  // Save plan
  const savePlan = useCallback(() => {
    if (!mealPlan) return
    if (savedPlans.length >= 1) {
      setStatusMessage('Free tier allows 1 saved plan. Upgrade to Premium for unlimited saves!')
      setTimeout(() => setStatusMessage(null), 4000)
      return
    }
    const plan: SavedPlan = {
      id: Date.now().toString(),
      name: mealPlan?.week_name || `Plan ${savedPlans.length + 1}`,
      created_at: new Date().toISOString(),
      meal_plan: mealPlan,
      grocery_list: groceryList
    }
    const updated = [...savedPlans, plan]
    setSavedPlans(updated)
    localStorage.setItem('mealplanner_saved_plans', JSON.stringify(updated))
    setStatusMessage('Plan saved successfully!')
    setTimeout(() => setStatusMessage(null), 3000)
  }, [mealPlan, groceryList, savedPlans])

  // Load saved plan
  const loadPlan = useCallback((plan: SavedPlan) => {
    if (plan?.meal_plan) setMealPlan(plan.meal_plan)
    if (plan?.grocery_list) setGroceryList(plan.grocery_list)
    setShowOnboarding(false)
    setActiveTab('planner')
  }, [])

  // Delete saved plan
  const deleteSavedPlan = useCallback((id: string) => {
    const updated = savedPlans.filter(p => p.id !== id)
    setSavedPlans(updated)
    localStorage.setItem('mealplanner_saved_plans', JSON.stringify(updated))
  }, [savedPlans])

  // Reset preferences
  const resetPreferences = useCallback(() => {
    setPreferences({ dietaryPreference: 'both', budgetTier: 'medium', familySize: 4, currency: 'INR' })
    setStatusMessage('Preferences reset to defaults')
    setTimeout(() => setStatusMessage(null), 3000)
  }, [])

  // Toggle filter
  const toggleFilter = useCallback((filter: string) => {
    setSelectedFilters(prev => prev.includes(filter) ? prev.filter(f => f !== filter) : [...prev, filter])
  }, [])

  // Toggle meal expansion
  const toggleMealExpansion = useCallback((key: string) => {
    setExpandedMeal(prev => prev === key ? null : key)
  }, [])

  // Toggle recipe expansion
  const toggleRecipeExpansion = useCallback((key: string) => {
    setExpandedRecipe(prev => prev === key ? null : key)
  }, [])

  // Derived values
  const days = Array.isArray(effectivePlan?.days) ? effectivePlan.days : []
  const groceryItems = Array.isArray(effectiveGrocery?.items) ? effectiveGrocery.items : []
  const groupedGrocery = groupByCategory(groceryItems)
  const boughtCount = boughtItems.size
  const displayRecipes = Array.isArray(effectiveRecipes) ? effectiveRecipes : []

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-stone-50 text-stone-800 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-white border-b border-stone-200 shadow-sm">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
                <Leaf className="h-4 w-4 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-stone-800 leading-tight">MealPlanner</h1>
                <p className="text-[10px] text-stone-400 leading-tight">Plan. Buy Less. Waste Less.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-stone-500 cursor-pointer hidden sm:block">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} className="data-[state=checked]:bg-emerald-600" />
            </div>
          </div>
        </header>

        {/* Status / Error messages */}
        {error && (
          <div className="max-w-5xl mx-auto w-full px-4 mt-2">
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="flex-1">{error}</span>
              <button onClick={() => setError(null)} className="shrink-0"><X className="h-4 w-4" /></button>
            </div>
          </div>
        )}
        {statusMessage && (
          <div className="max-w-5xl mx-auto w-full px-4 mt-2">
            <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
              <Check className="h-4 w-4 shrink-0" />
              <span className="flex-1">{statusMessage}</span>
            </div>
          </div>
        )}
        {agentMessage && !error && !statusMessage && !loading && (
          <div className="max-w-5xl mx-auto w-full px-4 mt-2">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
              {renderMarkdown(agentMessage)}
              <button onClick={() => setAgentMessage(null)} className="mt-1 text-xs text-blue-500 underline">Dismiss</button>
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {loading && (
          <div className="max-w-5xl mx-auto w-full px-4 mt-2">
            <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
              <div>
                <p className="text-sm font-medium text-amber-800">Generating your meal plan...</p>
                <p className="text-xs text-amber-600 mt-0.5">Our AI is crafting personalized meals for your family</p>
              </div>
            </div>
          </div>
        )}

        {/* Onboarding or Main Content */}
        {showOnboarding && !effectivePlan ? (
          <OnboardingSection preferences={preferences} setPreferences={setPreferences} onGenerate={generatePlan} loading={loading} />
        ) : (
          <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full">
            {/* Tabs Navigation */}
            <div className="px-4 pt-3">
              <div className="flex gap-1 bg-stone-100 rounded-xl p-1 overflow-x-auto">
                {[
                  { id: 'planner', label: 'Planner', icon: Calendar },
                  { id: 'recipes', label: 'Recipes', icon: List },
                  { id: 'grocery', label: 'Grocery', icon: ShoppingCart },
                  { id: 'settings', label: 'Settings', icon: Settings }
                ].map(tab => {
                  const Icon = tab.icon
                  const isActive = activeTab === tab.id
                  return (
                    <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap flex-1 justify-center ${isActive ? 'bg-white text-emerald-700 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}>
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto px-4 pb-6">
              {/* ========== PLANNER TAB ========== */}
              {activeTab === 'planner' && (
                <div className="space-y-4 pt-4">
                  {/* Plan Header */}
                  {effectivePlan && (
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-bold text-stone-800">{effectivePlan?.week_name ?? 'Weekly Meal Plan'}</h2>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 text-[10px]">
                            <Users className="h-3 w-3 mr-1" /> {effectivePlan?.family_size ?? preferences.familySize} members
                          </Badge>
                          <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-[10px]">
                            {effectivePlan?.dietary_preference ?? preferences.dietaryPreference}
                          </Badge>
                          <Badge variant="secondary" className="bg-blue-100 text-blue-700 text-[10px]">
                            {effectivePlan?.budget_tier ?? preferences.budgetTier} budget
                          </Badge>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={generatePlan} disabled={loading} variant="default" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
                      New Plan
                    </Button>
                    <Button onClick={generateGroceryList} disabled={loading || !effectivePlan} variant="outline" size="sm" className="border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                      <ShoppingCart className="h-3.5 w-3.5 mr-1.5" /> Grocery List
                    </Button>
                    <Button onClick={getBudgetInsights} disabled={loading || !effectivePlan} variant="outline" size="sm" className="border-amber-300 text-amber-700 hover:bg-amber-50">
                      <TrendingUp className="h-3.5 w-3.5 mr-1.5" /> Budget Tips
                    </Button>
                    <Button onClick={savePlan} disabled={!mealPlan} variant="outline" size="sm" className="border-stone-300 text-stone-600 hover:bg-stone-50">
                      <Bookmark className="h-3.5 w-3.5 mr-1.5" /> Save Plan
                    </Button>
                  </div>

                  {/* Budget Insight Card (if available) */}
                  {effectiveBudget && <BudgetInsightCard insight={effectiveBudget} />}

                  {/* Day Cards */}
                  {days.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {days.map((dayPlan, i) => (
                        <DayCard key={dayPlan?.day ?? i} dayPlan={dayPlan} expandedMeal={expandedMeal} onToggleMeal={toggleMealExpansion} />
                      ))}
                    </div>
                  ) : (
                    <Card className="border-stone-200">
                      <CardContent className="py-12 text-center">
                        <Calendar className="h-12 w-12 text-stone-300 mx-auto mb-3" />
                        <p className="text-stone-500 text-sm">No meal plan yet. Click "New Plan" to generate one.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* ========== RECIPES TAB ========== */}
              {activeTab === 'recipes' && (
                <div className="space-y-4 pt-4">
                  <h2 className="text-lg font-bold text-stone-800">Recipe Ideas</h2>

                  {/* Search */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                      <Input placeholder="Search recipes (e.g., quick lunch, paneer...)" value={recipeSearchQuery} onChange={(e) => setRecipeSearchQuery(e.target.value)} className="pl-9 border-stone-200" onKeyDown={(e) => { if (e.key === 'Enter') searchRecipes() }} />
                    </div>
                    <Button onClick={searchRecipes} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0">
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    </Button>
                  </div>

                  {/* Filter Chips */}
                  <div className="flex flex-wrap gap-2">
                    {['Veg', 'Non-Veg', 'Quick (<30min)', 'Budget', 'Kid-Friendly'].map(filter => {
                      const isSelected = selectedFilters.includes(filter)
                      return (
                        <button key={filter} onClick={() => toggleFilter(filter)} className={`text-xs px-3 py-1.5 rounded-full border transition-all ${isSelected ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-300'}`}>
                          {filter}
                        </button>
                      )
                    })}
                  </div>

                  {/* Recipe Cards */}
                  {displayRecipes.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {displayRecipes.map((recipe, i) => (
                        <RecipeCard key={recipe?.title ?? i} recipe={recipe} isExpanded={expandedRecipe === (recipe?.title ?? String(i))} onToggle={() => toggleRecipeExpansion(recipe?.title ?? String(i))} />
                      ))}
                    </div>
                  ) : (
                    <Card className="border-stone-200">
                      <CardContent className="py-12 text-center">
                        <Search className="h-12 w-12 text-stone-300 mx-auto mb-3" />
                        <p className="text-stone-500 text-sm">Search for recipes or let our AI suggest some.</p>
                        <Button onClick={searchRecipes} disabled={loading} className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white" size="sm">
                          <Star className="h-3.5 w-3.5 mr-1.5" /> Suggest Recipes
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* ========== GROCERY TAB ========== */}
              {activeTab === 'grocery' && (
                <div className="space-y-4 pt-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-stone-800">Grocery List</h2>
                    {groceryItems.length > 0 && (
                      <div className="flex gap-2">
                        <Button onClick={copyGroceryList} variant="outline" size="sm" className="border-stone-200 text-stone-600">
                          {copiedStatus ? <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                          {copiedStatus ? 'Copied!' : 'Copy'}
                        </Button>
                        <Button onClick={exportCSV} variant="outline" size="sm" className="border-stone-200 text-stone-600">
                          <Download className="h-3.5 w-3.5 mr-1.5" /> CSV
                        </Button>
                      </div>
                    )}
                  </div>

                  {groceryItems.length > 0 ? (
                    <>
                      {/* Progress bar */}
                      <div className="bg-white border border-stone-200 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-stone-500">{boughtCount} of {groceryItems.length} items checked</span>
                          <span className="text-xs font-medium text-emerald-600">{groceryItems.length > 0 ? Math.round((boughtCount / groceryItems.length) * 100) : 0}%</span>
                        </div>
                        <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full transition-all duration-300" style={{ width: `${groceryItems.length > 0 ? (boughtCount / groceryItems.length) * 100 : 0}%` }} />
                        </div>
                      </div>

                      {/* Categories */}
                      <div className="space-y-2">
                        {Object.entries(groupedGrocery).map(([category, items], i) => (
                          <GroceryCategorySection key={category} category={category} items={items} boughtItems={boughtItems} onToggleBought={toggleBought} defaultOpen={i < 3} />
                        ))}
                      </div>

                      {/* Summary */}
                      <Card className="border-emerald-200 bg-emerald-50/50">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1.5">
                                <ShoppingCart className="h-4 w-4 text-emerald-600" />
                                <span className="text-sm text-stone-600">{groceryItems.length} items</span>
                              </div>
                              {effectiveGrocery?.family_size && (
                                <div className="flex items-center gap-1">
                                  <Users className="h-3.5 w-3.5 text-stone-400" />
                                  <span className="text-xs text-stone-500">Family of {effectiveGrocery.family_size}</span>
                                </div>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-stone-500">Estimated Total</p>
                              <p className="text-xl font-bold text-emerald-700">Rs. {(effectiveGrocery?.total_estimated_cost ?? 0).toLocaleString()}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  ) : (
                    <Card className="border-stone-200">
                      <CardContent className="py-12 text-center">
                        <ShoppingCart className="h-12 w-12 text-stone-300 mx-auto mb-3" />
                        <p className="text-stone-500 text-sm mb-1">No grocery list yet.</p>
                        <p className="text-xs text-stone-400">Generate a grocery list from your meal plan first.</p>
                        <Button onClick={() => { setActiveTab('planner') }} variant="outline" size="sm" className="mt-4 border-emerald-300 text-emerald-700">
                          <Calendar className="h-3.5 w-3.5 mr-1.5" /> Go to Planner
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* ========== SETTINGS TAB ========== */}
              {activeTab === 'settings' && (
                <div className="space-y-4 pt-4 max-w-lg">
                  <h2 className="text-lg font-bold text-stone-800">Settings</h2>

                  <Card className="border-stone-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm text-stone-700">Preferences</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {/* Dietary Preference */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-stone-700">Dietary Preference</Label>
                        <RadioGroup value={preferences.dietaryPreference} onValueChange={(val) => setPreferences(prev => ({ ...prev, dietaryPreference: val }))} className="flex flex-wrap gap-3">
                          <div className="flex items-center gap-1.5">
                            <RadioGroupItem value="vegetarian" id="s-veg" />
                            <Label htmlFor="s-veg" className="text-sm cursor-pointer">Vegetarian</Label>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <RadioGroupItem value="non-vegetarian" id="s-nonveg" />
                            <Label htmlFor="s-nonveg" className="text-sm cursor-pointer">Non-Vegetarian</Label>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <RadioGroupItem value="both" id="s-both" />
                            <Label htmlFor="s-both" className="text-sm cursor-pointer">Both</Label>
                          </div>
                        </RadioGroup>
                      </div>

                      {/* Budget Tier */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-stone-700">Budget Tier</Label>
                        <Select value={preferences.budgetTier} onValueChange={(val) => setPreferences(prev => ({ ...prev, budgetTier: val }))}>
                          <SelectTrigger className="border-stone-200">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low Budget</SelectItem>
                            <SelectItem value="medium">Medium Budget</SelectItem>
                            <SelectItem value="high">High Budget</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Family Size */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-stone-700">Family Size</Label>
                        <div className="flex items-center gap-3">
                          <Button variant="outline" size="icon" className="h-8 w-8 border-stone-200" onClick={() => setPreferences(prev => ({ ...prev, familySize: Math.max(1, prev.familySize - 1) }))}>
                            <Minus className="h-3 w-3" />
                          </Button>
                          <div className="flex items-center gap-1.5 bg-stone-50 px-4 py-1.5 rounded-lg min-w-[60px] justify-center">
                            <Users className="h-4 w-4 text-stone-500" />
                            <span className="font-bold text-lg text-stone-800">{preferences.familySize}</span>
                          </div>
                          <Button variant="outline" size="icon" className="h-8 w-8 border-stone-200" onClick={() => setPreferences(prev => ({ ...prev, familySize: Math.min(8, prev.familySize + 1) }))}>
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Currency Display */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-stone-700">Display Currency</Label>
                        <Select value={preferences.currency} onValueChange={(val) => setPreferences(prev => ({ ...prev, currency: val }))}>
                          <SelectTrigger className="border-stone-200">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="INR">INR (Indian Rupee)</SelectItem>
                            <SelectItem value="USD">USD (US Dollar)</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-[10px] text-stone-400">Note: Prices from the AI are always in INR</p>
                      </div>

                      <Separator className="bg-stone-200" />

                      <Button onClick={resetPreferences} variant="outline" size="sm" className="border-stone-200 text-stone-600">
                        <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Reset to Defaults
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Saved Plans */}
                  <Card className="border-stone-200">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm text-stone-700">Saved Plans</CardTitle>
                        <Badge variant="secondary" className="bg-stone-100 text-stone-500 text-[10px]">Free: {savedPlans.length}/1</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {savedPlans.length > 0 ? (
                        savedPlans.map(plan => (
                          <div key={plan.id} className="flex items-center justify-between p-3 bg-stone-50 rounded-lg border border-stone-100">
                            <div className="flex items-center gap-2 min-w-0">
                              <Bookmark className="h-4 w-4 text-emerald-600 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-stone-700 truncate">{plan?.name ?? 'Saved Plan'}</p>
                                <p className="text-[10px] text-stone-400">{plan?.created_at ? new Date(plan.created_at).toLocaleDateString() : ''}</p>
                              </div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <Button onClick={() => loadPlan(plan)} variant="ghost" size="icon" className="h-7 w-7 text-emerald-600 hover:text-emerald-700">
                                <Calendar className="h-3.5 w-3.5" />
                              </Button>
                              <Button onClick={() => deleteSavedPlan(plan.id)} variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600">
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-stone-400 text-center py-4">No saved plans yet. Generate a plan and save it!</p>
                      )}

                      {/* Premium upsell */}
                      <div className="mt-3 p-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-lg">
                        <div className="flex items-start gap-2">
                          <Star className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-xs font-semibold text-amber-800">Premium Plan</p>
                            <p className="text-[10px] text-amber-700 mt-0.5">Unlimited saves, nutrition info, detailed budget insights, and more.</p>
                            <p className="text-xs font-bold text-amber-900 mt-1">Rs. 399/month</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Agent Info */}
                  <AgentStatusSection activeAgentId={activeAgentId} loading={loading} />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom agent status (shown on all tabs except settings) */}
        {activeTab !== 'settings' && !showOnboarding && (
          <div className="max-w-5xl mx-auto w-full px-4 pb-4">
            <AgentStatusSection activeAgentId={activeAgentId} loading={loading} />
          </div>
        )}
      </div>
    </ErrorBoundary>
  )
}
