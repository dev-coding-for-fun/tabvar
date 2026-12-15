import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Container,
  Group,
  Modal,
  Stack,
  Text,
  TextInput,
  Title,
  useMantineTheme,
} from "@mantine/core";
import { Link, useFetcher, useLocation, useSearchParams } from "react-router";
import {
  IconArrowBack,
  IconArrowsUpDown,
  IconCheck,
  IconRobot,
  IconSquarePlus,
  IconTextPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import {
  DragDropContext,
  Draggable,
  type DraggableProvided,
  Droppable,
  type DroppableProvided,
  type DropResult,
} from "@hello-pangea/dnd";
import type { Crag, Route, Sector, User } from "~/lib/models";
import { ConfiguredRichTextEditor } from "~/components/ConfiguredRichTextEditor";
import { RichTextViewer } from "~/components/RichTextViewer";
import { SectorCard } from "~/components/SectorCard";
import { TopoGallery } from "~/components/TopoGallery";

interface ActionResponse {
  success: boolean;
  error?: string;
}

interface CragPageLegacyProps {
  crag: Crag;
  user: User | null;
}

export function CragPageLegacy({ crag: initialCrag, user }: CragPageLegacyProps) {
  const [crag, setCrag] = useState(initialCrag);
  const theme = useMantineTheme();
  const canEdit = user && (user.role === "admin" || user.role === "super");
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const editingRouteIdFromParams = searchParams.get("editroute");
  const [localEditingRouteId, setLocalEditingRouteId] = useState<string | null>(
    editingRouteIdFromParams
  );
  const [reorderingSectorId, setReorderingSectorId] = useState<number | null>(null);
  const [newRouteSectorId, setNewRouteSectorId] = useState<number | null>(null);
  const [deleteRouteId, setDeleteRouteId] = useState<number | null>(null);
  const [deleteRouteName, setDeleteRouteName] = useState<string>("");
  const [sortingSectors, setSortingSectors] = useState(false);
  const [deleteCragModalOpen, setDeleteCragModalOpen] = useState(false);
  const [isEditingCragName, setIsEditingCragName] = useState(false);
  const [cragName, setCragName] = useState(crag.name);
  const deleteFetcher = useFetcher();
  const sectorNameFetcher = useFetcher();
  const sectorCreateFetcher = useFetcher();
  const sectorDeleteFetcher = useFetcher();
  const deleteCragFetcher = useFetcher();
  const cragNameFetcher = useFetcher();
  const [isEditingCragNotes, setIsEditingCragNotes] = useState(false);
  const cragNotesFetcher = useFetcher<ActionResponse>();

  useEffect(() => {
    if (location.hash) {
      const element = document.getElementById(location.hash.substring(1));
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    }
  }, [location.hash, crag]);

  useEffect(() => {
    setCrag(initialCrag);
    setCragName(initialCrag.name);
  }, [initialCrag]);

  useEffect(() => {
    const paramId = searchParams.get("editroute");
    if (paramId !== localEditingRouteId) {
      setLocalEditingRouteId(paramId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (cragNotesFetcher.state === "idle" && cragNotesFetcher.data?.success) {
      setIsEditingCragNotes(false);
    }
  }, [cragNotesFetcher.state, cragNotesFetcher.data]);

  const handleEditClick = (routeId: number) => {
    const routeIdStr = routeId.toString();
    setLocalEditingRouteId(routeIdStr);
    searchParams.set("editroute", routeIdStr);
    setSearchParams(searchParams, { preventScrollReset: true, replace: true });
  };

  const handleCancelEdit = () => {
    setLocalEditingRouteId(null);
    searchParams.delete("editroute");
    setSearchParams(searchParams, { preventScrollReset: true, replace: true });
  };

  const handleNewRoute = (sectorId: number) => {
    setNewRouteSectorId(sectorId);
  };

  const handleCancelNewRoute = () => {
    setNewRouteSectorId(null);
  };

  const handleSectorReorder = async (
    sectors: Sector[],
    sourceIndex: number,
    destinationIndex: number
  ) => {
    const [reorderedSector] = sectors.splice(sourceIndex, 1);
    sectors.splice(destinationIndex, 0, reorderedSector);

    setCrag((prevCrag) => ({
      ...prevCrag,
      sectors: sectors.map((sector, index) => ({ ...sector, sortOrder: index + 1 })),
    }));

    const formData = new FormData();
    formData.append("action", "update_sector_order");
    formData.append(
      "sectors",
      JSON.stringify(
        sectors.map((sector, index) => ({
          id: sector.id,
          sortOrder: index + 1,
        }))
      )
    );

    await fetch(window.location.pathname, {
      method: "POST",
      body: formData,
    });
  };

  const handleRouteReorder = async (
    sectorId: number,
    routes: Route[],
    sourceIndex: number,
    destinationIndex: number
  ) => {
    const [reorderedRoute] = routes.splice(sourceIndex, 1);
    routes.splice(destinationIndex, 0, reorderedRoute);

    const updatedSectors = crag.sectors.map((s) => {
      if (s.id === sectorId) {
        return {
          ...s,
          routes: routes.map((route, index) => ({ ...route, sortOrder: index + 1 })),
        };
      }
      return s;
    });

    setCrag((prevCrag) => ({
      ...prevCrag,
      sectors: updatedSectors,
    }));

    const formData = new FormData();
    formData.append("action", "update_route_order");
    formData.append("sectorId", sectorId.toString());
    formData.append(
      "routes",
      JSON.stringify(
        routes.map((route, index) => ({
          id: route.id,
          sortOrder: index + 1,
        }))
      )
    );

    fetch(window.location.pathname, {
      method: "POST",
      body: formData,
    });
  };

  const handleRouteMove = async (
    sourceSectorId: number,
    destinationSectorId: number,
    sourceIndex: number,
    destinationIndex: number,
    routeId: number
  ) => {
    let movedRoute: Route | undefined;
    let sourceRoutes: Route[] = [];
    let destinationRoutes: Route[] = [];

    crag.sectors.forEach((s) => {
      if (s.id === sourceSectorId) {
        sourceRoutes = [...(s.routes || [])];
        [movedRoute] = sourceRoutes.splice(sourceIndex, 1);
      }
      if (s.id === destinationSectorId) {
        destinationRoutes = [...(s.routes || [])];
      }
    });

    if (!movedRoute) {
      console.error("Moved route not found!");
      return;
    }

    destinationRoutes.splice(destinationIndex, 0, {
      ...movedRoute,
      sectorId: destinationSectorId,
    });

    setCrag((prevCrag) => ({
      ...prevCrag,
      sectors: prevCrag.sectors.map((s) => {
        if (s.id === sourceSectorId) {
          return {
            ...s,
            routes: sourceRoutes.map((route, index) => ({ ...route, sortOrder: index + 1 })),
          };
        }
        if (s.id === destinationSectorId) {
          return {
            ...s,
            routes: destinationRoutes.map((route, index) => ({
              ...route,
              sortOrder: index + 1,
            })),
          };
        }
        return s;
      }),
    }));

    const moveRouteFormData = new FormData();
    moveRouteFormData.append("action", "move_route");
    moveRouteFormData.append("routeId", routeId.toString());
    moveRouteFormData.append("destinationSectorId", destinationSectorId.toString());

    await fetch(window.location.pathname, {
      method: "POST",
      body: moveRouteFormData,
    });

    const sourceOrderFormData = new FormData();
    sourceOrderFormData.append("action", "update_route_order");
    sourceOrderFormData.append("sectorId", sourceSectorId.toString());
    sourceOrderFormData.append(
      "routes",
      JSON.stringify(
        sourceRoutes.map((route, index) => ({
          id: route.id,
          sortOrder: index + 1,
        }))
      )
    );
    await fetch(window.location.pathname, {
      method: "POST",
      body: sourceOrderFormData,
    });

    const destOrderFormData = new FormData();
    destOrderFormData.append("action", "update_route_order");
    destOrderFormData.append("sectorId", destinationSectorId.toString());
    destOrderFormData.append(
      "routes",
      JSON.stringify(
        destinationRoutes.map((route, index) => ({
          id: route.id,
          sortOrder: index + 1,
        }))
      )
    );
    await fetch(window.location.pathname, {
      method: "POST",
      body: destOrderFormData,
    });
  };

  const handleReorderDragEnd = async (result: DropResult) => {
    const { source, destination, type } = result;
    if (!destination) return;

    if (type === "sector") {
      if (source.index === destination.index) return;
      await handleSectorReorder([...crag.sectors], source.index, destination.index);
      return;
    }

    if (type === "route") {
      const sourceSectorId = parseInt(source.droppableId);
      const destinationSectorId = parseInt(destination.droppableId);
      const routeId = parseInt(result.draggableId);

      if (sourceSectorId === destinationSectorId) {
        if (source.index === destination.index) return;

        const sector = crag.sectors?.find((s) => s.id === sourceSectorId);
        if (!sector || !sector.routes) return;

        await handleRouteReorder(
          sourceSectorId,
          [...sector.routes],
          source.index,
          destination.index
        );
      } else {
        await handleRouteMove(
          sourceSectorId,
          destinationSectorId,
          source.index,
          destination.index,
          routeId
        );
      }
    }
  };

  const handleDeleteClick = (routeId: number, routeName: string) => {
    setDeleteRouteId(routeId);
    setDeleteRouteName(routeName);
  };

  const handleConfirmDelete = async () => {
    if (!deleteRouteId) return;

    const sectorWithRoute = crag.sectors?.find((sector) =>
      sector.routes?.some((route) => route.id === deleteRouteId)
    );

    if (sectorWithRoute) {
      sectorWithRoute.routes = sectorWithRoute.routes?.filter(
        (route) => route.id !== deleteRouteId
      );
    }

    deleteFetcher.submit(
      { action: "delete_route", routeId: deleteRouteId.toString() },
      { method: "post" }
    );

    setDeleteRouteId(null);
  };

  const handleSectorNameChange = async (sectorId: number, newName: string) => {
    setCrag((prevCrag) => ({
      ...prevCrag,
      sectors: prevCrag.sectors.map((sector) =>
        sector.id === sectorId ? { ...sector, name: newName } : sector
      ),
    }));

    const formData = new FormData();
    formData.append("action", "update_sector_name");
    formData.append("sectorId", sectorId.toString());
    formData.append("name", newName);
    sectorNameFetcher.submit(formData, { method: "post" });
  };

  const handleAddSector = async () => {
    const optimisticSector: Sector = {
      id: Date.now(),
      name: "Untitled Sector",
      cragId: crag.id,
      routes: [],
      latitude: null,
      longitude: null,
      sortOrder: -1,
      createdAt: new Date().toISOString(),
    };

    setCrag((prevCrag) => ({
      ...prevCrag,
      sectors: [optimisticSector, ...(prevCrag.sectors || [])],
    }));

    const formData = new FormData();
    formData.append("action", "create_sector");
    formData.append("cragId", crag.id.toString());
    formData.append("name", "Untitled Sector");

    sectorCreateFetcher.submit(formData, { method: "post" });
  };

  const handleDeleteSector = (sectorId: number) => {
    setCrag((prevCrag) => ({
      ...prevCrag,
      sectors: prevCrag.sectors.filter((s) => s.id !== sectorId),
    }));

    const formData = new FormData();
    formData.append("action", "delete_sector");
    formData.append("sectorId", sectorId.toString());
    sectorDeleteFetcher.submit(formData, { method: "post" });
  };

  const handleDeleteCrag = async () => {
    const formData = new FormData();
    formData.append("action", "delete_crag");
    formData.append("cragId", crag.id.toString());

    deleteCragFetcher.submit(formData, { method: "post" });
  };

  const handleCragNameSubmit = () => {
    if (cragName !== crag.name) {
      setCrag((prevCrag) => ({
        ...prevCrag,
        name: cragName,
      }));

      const formData = new FormData();
      formData.append("action", "update_crag_name");
      formData.append("cragId", crag.id.toString());
      formData.append("name", cragName);
      cragNameFetcher.submit(formData, { method: "post" });
    }
    setIsEditingCragName(false);
  };

  return (
    <Container size="xl" py="xl">
      <Modal
        opened={deleteRouteId !== null}
        onClose={() => setDeleteRouteId(null)}
        title="Delete Route"
        size="sm"
      >
        <Stack>
          <Text>Are you sure you want to delete &ldquo;{deleteRouteName}&rdquo;?</Text>
          <Text size="sm" c="red">
            This action cannot be undone.
          </Text>
          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => setDeleteRouteId(null)}>
              Cancel
            </Button>
            <Button color="red" onClick={handleConfirmDelete}>
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={deleteCragModalOpen}
        onClose={() => setDeleteCragModalOpen(false)}
        title="Delete Crag"
        size="sm"
      >
        <Stack>
          <Text>Are you sure you want to delete &ldquo;{crag.name}&rdquo;?</Text>
          <Text size="sm" c="red">
            This action cannot be undone.
          </Text>
          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={() => setDeleteCragModalOpen(false)}>
              Cancel
            </Button>
            <Button color="red" onClick={handleDeleteCrag}>
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Stack gap="xs">
        <Group justify="space-between" gap="xs">
          <Group gap="xs">
            <ActionIcon
              component={Link}
              to="/topos"
              variant="subtle"
              size="lg"
              color="gray"
              title="Back to Crags"
            >
              <IconArrowBack size={20} />
            </ActionIcon>
            {canEdit && isEditingCragName ? (
              <TextInput
                value={cragName}
                onChange={(event) => setCragName(event.currentTarget.value)}
                onBlur={handleCragNameSubmit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleCragNameSubmit();
                  } else if (e.key === "Escape") {
                    setCragName(crag.name);
                    setIsEditingCragName(false);
                  }
                }}
                size="xl"
                styles={{
                  input: {
                    fontSize: "var(--mantine-font-size-h1)",
                    fontWeight: "bold",
                  },
                }}
                autoFocus
              />
            ) : (
              <Title
                order={1}
                style={{
                  cursor: canEdit ? "pointer" : "default",
                }}
                onClick={() => canEdit && setIsEditingCragName(true)}
              >
                {crag.name}
              </Title>
            )}
            {crag.statsPublicIssueCount && (
              <Badge circle color="red" size="lg" variant="filled">
                {crag.statsPublicIssueCount}
              </Badge>
            )}
            {canEdit && (
              <>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  size="lg"
                  title="Add Sector"
                  onClick={handleAddSector}
                >
                  <IconTextPlus size={20} />
                </ActionIcon>
                <ActionIcon
                  variant={sortingSectors ? "filled" : "subtle"}
                  color={sortingSectors ? "blue" : "gray"}
                  size="lg"
                  title={sortingSectors ? "Save Order" : "Sort Sectors"}
                  onClick={() => setSortingSectors(!sortingSectors)}
                  disabled={
                    reorderingSectorId !== null ||
                    localEditingRouteId !== null ||
                    newRouteSectorId !== null
                  }
                >
                  <IconArrowsUpDown size={20} />
                </ActionIcon>
                <ActionIcon
                  component={Link}
                  to={`/topos/importer?cragId=${crag.id}`}
                  variant="subtle"
                  color="gray"
                  size="lg"
                  title="Import Data"
                  disabled={
                    reorderingSectorId !== null ||
                    localEditingRouteId !== null ||
                    newRouteSectorId !== null
                  }
                >
                  <IconRobot size={20} />
                </ActionIcon>
                <ActionIcon
                  variant="subtle"
                  color="red"
                  size="lg"
                  title="Delete Crag"
                  onClick={() => setDeleteCragModalOpen(true)}
                  disabled={
                    crag.sectors?.length > 0 ||
                    reorderingSectorId !== null ||
                    localEditingRouteId !== null ||
                    newRouteSectorId !== null
                  }
                >
                  <IconTrash size={20} />
                </ActionIcon>
              </>
            )}
          </Group>
        </Group>

        <TopoGallery
          attachments={crag.attachments ?? []}
          cragId={crag.id}
          canEdit={canEdit ?? false}
          size="md"
        />

        <Box>
          {isEditingCragNotes ? (
            <cragNotesFetcher.Form method="post">
              <input type="hidden" name="action" value="update_crag_notes" />
              <input type="hidden" name="cragId" value={crag.id.toString()} />
              <ConfiguredRichTextEditor
                name="notes"
                initialContent={crag.notes ?? ""}
                mt="xs"
              />
              <Group justify="flex-end" mt="xs" gap="xs">
                <ActionIcon
                  variant="subtle"
                  color="red"
                  onClick={() => setIsEditingCragNotes(false)}
                  title="Cancel"
                >
                  <IconX size={16} />
                </ActionIcon>
                <ActionIcon
                  variant="subtle"
                  color="green"
                  type="submit"
                  title="Save Notes"
                  loading={cragNotesFetcher.state !== "idle"}
                >
                  <IconCheck size={16} />
                </ActionIcon>
              </Group>
            </cragNotesFetcher.Form>
          ) : (
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              {crag.notes ? (
                <Box
                  style={{
                    flexGrow: 1,
                    cursor: canEdit ? "pointer" : "default",
                    fontSize: "var(--mantine-font-size-sm)",
                  }}
                  onClick={canEdit ? () => setIsEditingCragNotes(true) : undefined}
                >
                  <RichTextViewer content={crag.notes} />
                </Box>
              ) : (
                canEdit && (
                  <Button
                    leftSection={<IconSquarePlus size={16} />}
                    variant="subtle"
                    color="gray"
                    onClick={() => setIsEditingCragNotes(true)}
                  >
                    Add Notes
                  </Button>
                )
              )}
            </Group>
          )}
        </Box>

        <DragDropContext onDragEnd={handleReorderDragEnd}>
          <Droppable droppableId="sectors" type="sector" isDropDisabled={!sortingSectors}>
            {(provided: DroppableProvided) => (
              <Stack gap="md" ref={provided.innerRef} {...provided.droppableProps}>
                {crag.sectors?.map((sector, index) => (
                  <Draggable
                    key={sector.id}
                    draggableId={sector.id.toString()}
                    index={index}
                    isDragDisabled={!sortingSectors}
                  >
                    {(provided: DraggableProvided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        style={{
                          ...provided.draggableProps.style,
                          opacity: snapshot.isDragging ? 0.8 : 1,
                          transform: snapshot.isDragging
                            ? `${provided.draggableProps.style?.transform} scale(1.02)`
                            : provided.draggableProps.style?.transform,
                        }}
                      >
                        <SectorCard
                          sector={sector}
                          theme={theme}
                          canEdit={!!canEdit}
                          editingRouteId={localEditingRouteId}
                          reorderingSectorId={reorderingSectorId}
                          newRouteSectorId={newRouteSectorId}
                          sortingSectors={sortingSectors}
                          onNewRoute={handleNewRoute}
                          onReorderingChange={setReorderingSectorId}
                          onEditClick={handleEditClick}
                          onCancelEdit={handleCancelEdit}
                          onCancelNewRoute={handleCancelNewRoute}
                          onDeleteClick={handleDeleteClick}
                          onSectorNameChange={handleSectorNameChange}
                          onDeleteSector={handleDeleteSector}
                          id={`sector-${sector.id}`}
                        />
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </Stack>
            )}
          </Droppable>
        </DragDropContext>
      </Stack>
    </Container>
  );
}
