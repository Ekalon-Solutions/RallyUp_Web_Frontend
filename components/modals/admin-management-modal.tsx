"use client"

import { useState, useEffect } from 'react'
import { apiClient, Admin, Club, User } from '@/lib/api'
import { formatDisplayDate } from '@/lib/utils'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CountryCodeSelect } from '@/components/country-code-select'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  UserPlus,
  Users,
  MoreHorizontal,
  Edit,
  Trash2,
  Shield,
  Mail,
  Phone,
  Search,
  UserCheck,
  Crown,
} from 'lucide-react'

interface AdminManagementModalProps {
  clubId: string
  clubName: string
  trigger?: React.ReactNode
}

interface CreateAdminForm {
  name: string
  email: string
  phoneNumber: string
  countryCode: string
  role: 'admin'
}

export function AdminManagementModal({ clubId, clubName, trigger }: AdminManagementModalProps) {
  const [open, setOpen] = useState(false)
  const [admins, setAdmins] = useState<Admin[]>([])
  const [loading, setLoading] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showAssignDialog, setShowAssignDialog] = useState(false)
  const [makeSuperAdminTarget, setMakeSuperAdminTarget] = useState<Admin | null>(null)
  const [makingSuperAdmin, setMakingSuperAdmin] = useState(false)
  const [createForm, setCreateForm] = useState<CreateAdminForm>({
    name: '',
    email: '',
    phoneNumber: '',
    countryCode: '+91',
    role: 'admin'
  })
  const [creating, setCreating] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Admin[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (open) {
      fetchAdmins()
    }
  }, [open, clubId])

  const fetchAdmins = async () => {
    try {
      setLoading(true)
      const response = await apiClient.getStaffByClub(clubId, { role: 'admin' })
      
      if (response.success && response.data) {
        setAdmins(response.data.staff)
      } else {
        toast.error(response.error || 'Failed to load admins')
      }
    } catch (error) {
      // console.error('Error fetching admins:', error)
      toast.error('Failed to load admins')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateAdmin = async () => {
    try {
      setCreating(true)
      
      if (!createForm.name || !createForm.email || !createForm.phoneNumber) {
        toast.error('Please fill in all required fields')
        return
      }

      if (!createForm.name.trim()) {
        toast.error('Admin name cannot be empty')
        return
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(createForm.email)) {
        toast.error('Please enter a valid email address')
        return
      }

      const phoneRegex = /^\d{9,15}$/
      if (!phoneRegex.test(createForm.phoneNumber)) {
        toast.error('Phone number must be 9-15 digits')
        return
      }

      const response = await apiClient.createStaffForClub(clubId, {
        ...createForm,
        role: createForm.role as 'admin' | 'volunteer'
      })
      
      if (response.success) {
        toast.success('Admin created successfully!')
        setShowCreateDialog(false)
        setCreateForm({
          name: '',
          email: '',
          phoneNumber: '',
          countryCode: '+91',
          role: 'admin'
        })
        fetchAdmins()
      } else {
        toast.error(response.error || 'Failed to create admin')
      }
    } catch (error) {
      // console.error('Error creating admin:', error)
      toast.error('Failed to create admin')
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteAdmin = async (adminId: string, adminName: string) => {
    if (!confirm(`Are you sure you want to remove "${adminName}" as an admin?`)) {
      return
    }

    try {
      const response = await apiClient.deleteStaffForClub(clubId, adminId)
      
      if (response.success) {
        toast.success('Admin removed successfully!')
        fetchAdmins()
      } else {
        toast.error(response.error || 'Failed to remove admin')
      }
    } catch (error) {
      // console.error('Error removing admin:', error)
      toast.error('Failed to remove admin')
    }
  }



  const searchAdmins = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    try {
      setSearching(true)
      const response = await apiClient.searchAdmins(query)
      
      if (response.success && response.data) {
        setSearchResults(response.data)
      } else {
        setSearchResults([])
      }
    } catch (error) {
      // console.error('Error searching admins:', error)
      setSearchResults([])
    } finally {
      setSearching(false)
    }
  }

  const handleAssignAdminToClub = async (admin: Admin, newRole: 'admin') => {
    try {
      setAssigning(true)
      
      const response = await apiClient.updateStaffForClub(clubId, admin._id, { role: newRole })
      
      if (response.success) {
        toast.success(`${admin.name} has been assigned to this club!`)
        setShowAssignDialog(false)
        setSearchQuery('')
        setSearchResults([])
        fetchAdmins()
      } else {
        toast.error(response.error || 'Failed to assign admin to club')
      }
    } catch (error) {
      // console.error('Error assigning admin to club:', error)
      toast.error('Failed to assign admin to club')
    } finally {
      setAssigning(false)
    }
  }

  const handleMakeSuperAdmin = async () => {
    if (!makeSuperAdminTarget) return
    setMakingSuperAdmin(true)
    try {
      const response = await apiClient.assignSuperAdmin(clubId, makeSuperAdminTarget._id)
      if (response.success) {
        toast.success(`${makeSuperAdminTarget.name} is now the super admin of ${clubName}`)
        setMakeSuperAdminTarget(null)
        fetchAdmins()
      } else {
        toast.error(response.error || 'Failed to assign super admin')
      }
    } catch {
      toast.error('Failed to assign super admin')
    } finally {
      setMakingSuperAdmin(false)
    }
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery) {
        searchAdmins(searchQuery)
      } else {
        setSearchResults([])
      }
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, admins])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Users className="w-4 h-4 mr-2" />
            Manage Admins
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Admins - {clubName}</DialogTitle>
          <DialogDescription>
            Assign and manage administrators for this club
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Create Admin Button */}
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold">Club Administrators</h3>
              <p className="text-sm text-muted-foreground">
                Manage who can administer this club
              </p>
            </div>
            <div className="flex gap-2">
              <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <UserCheck className="w-4 h-4 mr-2" />
                    Assign Existing Admin
                  </Button>
                </DialogTrigger>
              </Dialog>
              <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Create New Admin
                  </Button>
                </DialogTrigger>
              </Dialog>
            </div>

            {/* Assign Existing User Dialog */}
            <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Assign Existing Admin to Club</DialogTitle>
                  <DialogDescription>
                    Search for existing admins to assign to {clubName}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="adminSearch">Search Admins</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                      <Input
                        id="adminSearch"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by name or email..."
                        className="pl-10"
                      />
                    </div>
                    {searching && (
                      <p className="text-sm text-muted-foreground">Searching...</p>
                    )}
                  </div>

                  {/* Search Results */}
                  {searchResults.length > 0 && (
                    <div className="space-y-2">
                      <Label>Available Admins</Label>
                      <div className="max-h-60 overflow-y-auto border rounded-lg">
                                                 {searchResults.map((admin) => {
                           const adminClubIds = (admin.clubs || []).map((c: Club | string) => (typeof c === "string" ? c : c?._id));
                           const isAlreadyInClub = adminClubIds.includes(clubId)
                           const isCurrentClubAdmin = admins.find(existingAdmin => existingAdmin._id === admin._id)
                          
                          return (
                            <div key={admin._id} className="flex items-center justify-between p-3 border-b last:border-b-0">
                              <div className="flex items-center space-x-3">
                                <Avatar className="w-8 h-8">
                                  <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs">
                                    {admin.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium">{admin.name}</span>
                                    <Badge variant="secondary" className="text-xs">
                                      <Shield className="w-3 h-3 mr-1" />
                                      {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                                    </Badge>
                                                                         {(admin.clubs || []).map((c: Club | string) => (
                                       <Badge key={typeof c === 'string' ? c : (c?._id ?? '')} variant="outline" className="text-xs">
                                         {typeof c === 'string' ? c : c?.name}
                                       </Badge>
                                     ))}
                                  </div>
                                  <div className="text-sm text-muted-foreground">{admin.email}</div>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                {isCurrentClubAdmin ? (
                                  <div className="text-sm text-muted-foreground">
                                    Already in this club
                                  </div>
                                ) : (
                                  <>
                                    <Button
                                      size="sm"
                                      onClick={() => handleAssignAdminToClub(admin, 'admin')}
                                      disabled={assigning}
                                    >
                                      <Shield className="w-3 h-3 mr-1" />
                                      Assign to Club
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {searchQuery && !searching && searchResults.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Users className="w-8 h-8 mx-auto mb-2" />
                      <p>No admins found matching "{searchQuery}"</p>
                      <p className="text-sm">Try a different search term</p>
                    </div>
                  )}

                  {!searchQuery && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Search className="w-8 h-8 mx-auto mb-2" />
                      <p>Search for admins to assign to this club</p>
                      <p className="text-sm">Enter a name or email address above</p>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAssignDialog(false)}>
                    Cancel
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Create New Admin Dialog */}
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Administrator</DialogTitle>
                  <DialogDescription>
                    Create a new administrator for {clubName}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="adminName">Name *</Label>
                    <Input
                      id="adminName"
                      value={createForm.name}
                      onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                      placeholder="Enter admin name"
                    />
                  </div>
                                     <div className="space-y-2">
                     <Label htmlFor="adminEmail">Email *</Label>
                     <Input
                       id="adminEmail"
                       type="email"
                       value={createForm.email}
                       onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                       placeholder="admin@club.com"
                     />
                     <p className={`text-xs ${createForm.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email) ? 'text-green-600' : 'text-muted-foreground'}`}>
                       {createForm.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(createForm.email) 
                         ? '✓ Valid email format' 
                         : 'Enter a valid email address'}
                     </p>
                   </div>
                  <div className="grid grid-cols-2 gap-4">
                                         <div className="space-y-2">
                       <Label htmlFor="adminPhone">Phone Number *</Label>
                       <Input
                         id="adminPhone"
                         value={createForm.phoneNumber}
                         onChange={(e) => {
                           const phoneNumber = e.target.value.replace(/\D/g, '').slice(0, 15)
                           setCreateForm({ ...createForm, phoneNumber })
                         }}
                         placeholder="1234567890"
                         maxLength={15}
                       />
                       <p className={`text-xs ${createForm.phoneNumber.length >= 9 && createForm.phoneNumber.length <= 15 ? 'text-green-600' : 'text-muted-foreground'}`}>
                         {createForm.phoneNumber.length >= 9 && createForm.phoneNumber.length <= 15 
                           ? '✓ Valid phone number format' 
                           : 'Enter phone number without country code (9-15 digits)'}
                       </p>
                     </div>
                    <div className="space-y-2">
                      <Label htmlFor="adminCountryCode">Country Code</Label>
                      <CountryCodeSelect
                        id="adminCountryCode"
                        value={createForm.countryCode}
                        onValueChange={(value) => setCreateForm({ ...createForm, countryCode: value })}
                      />
                    </div>
                  </div>

                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreateAdmin} disabled={creating}>
                    {creating ? 'Creating...' : 'Create Admin'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Admins Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admin</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      Loading admins...
                    </TableCell>
                  </TableRow>
                ) : admins.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <div className="text-muted-foreground">
                        <Users className="w-8 h-8 mx-auto mb-2" />
                        <p>No administrators assigned to this club</p>
                        <p className="text-sm">Add an admin to get started</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  admins.map((admin) => (
                    <TableRow key={admin._id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs">
                              {admin.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{admin.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {admin.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={admin.role === 'super_admin' ? 'default' : 'secondary'}>
                          <Shield className="w-3 h-3 mr-1" />
                          {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm space-y-1">
                          <div className="flex items-center space-x-1">
                            <Mail className="w-3 h-3" />
                            <span>{admin.email}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Phone className="w-3 h-3" />
                            <span>{admin.countryCode} {admin.phoneNumber}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={admin.isActive ? 'default' : 'secondary'}>
                          {admin.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatDisplayDate(admin.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            {admin.role !== 'super_admin' && (
                              <DropdownMenuItem
                                onClick={() => setMakeSuperAdminTarget(admin)}
                              >
                                <Crown className="mr-2 h-4 w-4" />
                                Make Super Admin
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDeleteAdmin(admin._id, admin.name)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Remove Admin
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </DialogContent>

      {/* Make Super Admin confirmation dialog */}
      <Dialog open={Boolean(makeSuperAdminTarget)} onOpenChange={(open) => !open && setMakeSuperAdminTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-500" />
              Make Super Admin?
            </DialogTitle>
            <DialogDescription>
              This will transfer primary ownership of <strong>{clubName}</strong> to this admin.
            </DialogDescription>
          </DialogHeader>
          {makeSuperAdminTarget && (
            <div className="rounded-lg border bg-muted/30 p-3 text-sm space-y-1">
              <p><strong>Admin:</strong> {makeSuperAdminTarget.name}</p>
              <p><strong>Email:</strong> {makeSuperAdminTarget.email}</p>
              <p><strong>Current role:</strong> {makeSuperAdminTarget.role === 'super_admin' ? 'Super Admin' : 'Admin'}</p>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            The current super admin will be downgraded to Admin (unless they own other clubs). This action can be reversed by reassigning super admin again.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMakeSuperAdminTarget(null)} disabled={makingSuperAdmin}>
              Cancel
            </Button>
            <Button onClick={handleMakeSuperAdmin} disabled={makingSuperAdmin}>
              {makingSuperAdmin ? 'Assigning…' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
